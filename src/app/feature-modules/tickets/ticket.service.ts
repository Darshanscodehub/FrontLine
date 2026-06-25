import ticketRepo, { type TicketDTO } from "./ticket.repo.js";
import categoryRepo from "../category/category.repo.js";
import userRepo from "../user/user.repo.js";
import { ticketResponse } from "./ticket.response.js";
import { pickAgentForCategory } from "./ticket.assignment.js";
import { Role } from "../user/user.types.js";
import type { TicketCreate } from "./tickets.types.js";

type TicketActionResult = { statusCode: number; message: string };

/**
 * Opens a ticket and auto-assigns it to the least-loaded agent in the
 * chosen category. If the category has zero agents, the ticket is still
 * created — a customer is never blocked from filing — but agentId stays
 * null and status stays "open", surfacing it on the manager's queue as
 * needing manual assignment instead of silently vanishing.
 */
const createTicket = async (
    companyId: string,
    customerId: string,
    input: TicketCreate
): Promise<TicketActionResult & { data: TicketDTO }> => {
    const category = await categoryRepo.findOneCategory({ id: input.categoryId, companyId });
    if (!category) throw ticketResponse.CATEGORY_NOT_FOUND;

    const agentId = await pickAgentForCategory(input.categoryId);

    try {
        const ticket = await ticketRepo.create({
            companyId,
            customerId,
            categoryId: input.categoryId,
            agentId,
            subject: input.subject,
            description: input.description,
            status: agentId ? "assigned" : "open",
        });
        return { ...ticketResponse.TICKET_CREATED_SUCCESSFULLY, data: ticket };
    } catch (error) {
        throw ticketResponse.TICKET_CREATION_FAIL;
    }
}

/**
 * Role-scoped fetch of a single ticket. A customer can only fetch their
 * own ticket; an agent only one assigned to them; a manager any ticket in
 * their company. Anyone reaching for a ticket outside their scope gets a
 * clean NOT_YOUR_TICKET rather than the ticket's data or a generic 404 —
 * per the spec's "refuse what shouldn't be allowed, gracefully" principle,
 * this should read as a deliberate refusal, not an accident.
 */
const getTicket = async (
    requester: { id: string; role: Role; companyId: string },
    ticketId: string
): Promise<TicketDTO> => {
    const ticket = await ticketRepo.findById(ticketId);
    if (!ticket || ticket.companyId !== requester.companyId) throw ticketResponse.TICKET_NOT_FOUND;

    if (requester.role === Role.customer && ticket.customerId !== requester.id) {
        throw ticketResponse.NOT_YOUR_TICKET;
    }
    if (requester.role === Role.companyAgent && ticket.agentId !== requester.id) {
        throw ticketResponse.NOT_YOUR_TICKET;
    }
    // companyAdmin / companyManager: no further restriction, full company queue.

    return ticket;
}

const listTickets = async (
    requester: { id: string; role: Role; companyId: string },
    statusFilter?: TicketDTO["status"]
): Promise<TicketDTO[]> => {
    if (requester.role === Role.customer) {
        return ticketRepo.findAll({ companyId: requester.companyId, customerId: requester.id, status: statusFilter });
    }
    if (requester.role === Role.companyAgent) {
        return ticketRepo.findAll({ companyId: requester.companyId, agentId: requester.id, status: statusFilter });
    }
    // companyAdmin / companyManager: the whole company's queue, unfiltered by owner.
    return ticketRepo.findAll({ companyId: requester.companyId, status: statusFilter });
}

/**
 * Manager-only. Moves a ticket to a different agent — including, per the
 * earlier design decision, an agent in a DIFFERENT category if needed.
 * Category is never re-checked here; it's a routing attribute set once at
 * creation, not a constraint on reassignment.
 *
 * Reassigning to a NEW agent forces status back to "assigned", since the
 * new agent hasn't started anything — "in_progress" must always mean the
 * CURRENT agent has actively begun work, never a stale claim left over
 * from whoever had it before. Reassigning to the SAME agent (a no-op
 * correction) leaves status untouched.
 */
const reassignTicket = async (
    companyId: string,
    ticketId: string,
    newAgentId: string
): Promise<TicketActionResult> => {
    const ticket = await ticketRepo.findById(ticketId);
    if (!ticket || ticket.companyId !== companyId) throw ticketResponse.TICKET_NOT_FOUND;
    if (ticket.status === "resolved") throw ticketResponse.TICKET_ALREADY_RESOLVED;

    const agent = await userRepo.findOne({ id: newAgentId, role: Role.companyAgent });
    if (!agent) throw ticketResponse.AGENT_NOT_FOUND;
    if (agent.companyId !== companyId) throw ticketResponse.AGENT_NOT_IN_THIS_COMPANY;

    try {
        if (ticket.agentId === newAgentId) {
            // No-op reassignment to the same agent: don't regress their progress.
            return ticketResponse.TICKET_REASSIGNED_SUCCESSFULLY;
        }
        await ticketRepo.update(ticketId, { agentId: newAgentId, status: "assigned" });
        return ticketResponse.TICKET_REASSIGNED_SUCCESSFULLY;
    } catch (error) {
        throw ticketResponse.TICKET_REASSIGN_FAIL;
    }
}

/**
 * Agent-only, and only the CURRENTLY assigned agent — manually flips
 * Assigned -> In Progress. No auto-trigger; this is a deliberate action
 * the agent takes, per the earlier design decision.
 */
const startProgress = async (agentId: string, ticketId: string): Promise<TicketActionResult> => {
    const ticket = await ticketRepo.findById(ticketId);
    if (!ticket || ticket.agentId !== agentId) throw ticketResponse.NOT_YOUR_TICKET;

    if (ticket.status === "resolved") throw ticketResponse.TICKET_ALREADY_RESOLVED;
    if (ticket.status === "in_progress") throw ticketResponse.TICKET_ALREADY_IN_PROGRESS;
    if (ticket.status === "open") throw ticketResponse.TICKET_NOT_ASSIGNED_YET;

    await ticketRepo.update(ticketId, { status: "in_progress" });
    return ticketResponse.STARTED_PROGRESS_SUCCESSFULLY;
}

/**
 * Agent-only, and only the currently assigned agent — resolves the
 * ticket. Requires the ticket to already be in_progress: resolving
 * straight from "assigned" would mean the customer never actually got
 * helped through a real exchange, which the spec frames as the heart of
 * the product. resolvedAt is stamped for the customer's resolution email
 * and the manager's reporting.
 */
const resolveTicket = async (agentId: string, ticketId: string): Promise<TicketActionResult> => {
    const ticket = await ticketRepo.findById(ticketId);
    if (!ticket || ticket.agentId !== agentId) throw ticketResponse.NOT_YOUR_TICKET;

    if (ticket.status === "resolved") throw ticketResponse.TICKET_ALREADY_RESOLVED;
    if (ticket.status !== "in_progress") throw ticketResponse.CANNOT_RESOLVE_UNSTARTED_TICKET;

    await ticketRepo.update(ticketId, { status: "resolved", resolvedAt: new Date() });
    return ticketResponse.TICKET_RESOLVED_SUCCESSFULLY;
}

/**
 * Agent or manager only — per the earlier design decision, reopening is
 * NEVER triggered automatically by a customer's message; it's always a
 * deliberate action by staff. Lands back in "in_progress" (not "open" or
 * "assigned") since it's the same agent picking the same ticket back up,
 * not a fresh, unstarted assignment.
 */
const reopenTicket = async (
    requester: { id: string; role: Role },
    ticketId: string
): Promise<TicketActionResult> => {
    const ticket = await ticketRepo.findById(ticketId);
    if (!ticket) throw ticketResponse.TICKET_NOT_FOUND;

    if (requester.role === Role.companyAgent && ticket.agentId !== requester.id) {
        throw ticketResponse.NOT_YOUR_TICKET;
    }

    if (ticket.status !== "resolved") throw ticketResponse.TICKET_NOT_RESOLVED_YET;

    await ticketRepo.update(ticketId, { status: "in_progress", resolvedAt: null });
    return ticketResponse.TICKET_REOPENED_SUCCESSFULLY;
}

/**
 * Customer-only, and only the ticket's own customer. Requires resolved
 * status — a ticket can't be rated mid-conversation, only after the fact.
 * One rating per ticket: re-rating an already-rated ticket is rejected
 * rather than silently overwriting the manager's visible record of it.
 */
const rateTicket = async (
    customerId: string,
    ticketId: string,
    rating: number
): Promise<TicketActionResult> => {
    const ticket = await ticketRepo.findById(ticketId);
    if (!ticket || ticket.customerId !== customerId) throw ticketResponse.NOT_YOUR_TICKET;

    if (ticket.status !== "resolved") throw ticketResponse.RATING_REQUIRES_RESOLVED_TICKET;
    if (ticket.rating !== null) throw ticketResponse.TICKET_ALREADY_RATED;

    await ticketRepo.update(ticketId, { rating });
    return ticketResponse.RATED_SUCCESSFULLY;
}

/**
 * Manager-only. Priority is a separate axis from status — it represents
 * escalation, per the earlier design decision, and never touches the
 * status state machine.
 */
const updatePriority = async (
    companyId: string,
    ticketId: string,
    priority: TicketDTO["priority"]
): Promise<TicketActionResult> => {
    const ticket = await ticketRepo.findById(ticketId);
    if (!ticket || ticket.companyId !== companyId) throw ticketResponse.TICKET_NOT_FOUND;

    await ticketRepo.update(ticketId, { priority });
    return ticketResponse.PRIORITY_UPDATED_SUCCESSFULLY;
}

export default {
    createTicket,
    getTicket,
    listTickets,
    reassignTicket,
    startProgress,
    resolveTicket,
    reopenTicket,
    rateTicket,
    updatePriority,
}