import ticketRepo from "./ticket.repo.js";
import categoriesService from "../categories/categories.service.js";
import userService from "../user/user.service.js";
import { ticketResponse } from "./ticket.response.js";
import { pickAgentForCategory } from "./tickets.assignment.js";
import { Role } from "../user/user.types.js";
import type { TicketCreate } from "./tickets.types.js";
import {
    emitTicketCreated,
    emitTicketReassigned,
    emitTicketStatusChanged,
    emitTicketPriorityChanged,
    emitTicketRated,
} from "../../utilities/ticket.events.js";

/**
 * Opens a ticket and auto-assigns it to the least-loaded agent in the
 * chosen category (see tickets.assignment.ts). If the category has zero
 * agents right now, the ticket is still created — a customer is never
 * blocked from filing — but agentId stays null and status stays "open".
 * That combination (open + no agent) is the explicit signal a manager's
 * queue should treat as "needs manual assignment," rather than this
 * ticket silently vanishing into a category nobody is staffing.
 */
const createTicket = async (companyId: string, customerId: string, input: TicketCreate) => {
    try {
        const category = await categoriesService.getOneCategory(companyId, input.categoryId);
        if (!category) throw ticketResponse.CATEGORY_NOT_FOUND;

        const agentId = await pickAgentForCategory(input.categoryId);

        const ticket = await ticketRepo.createTicket({
            companyId,
            customerId,
            categoryId: input.categoryId,
            agentId,
            subject: input.subject,
            description: input.description,
            status: agentId ? "assigned" : "open",
        });

        emitTicketCreated({
            ticketId: ticket.id,
            companyId,
            customerId,
            agentId,
            status: ticket.status,
            priority: ticket.priority,
        });

        return { ...ticketResponse.TICKET_CREATED_SUCCESSFULLY, data: ticket };
    } catch (error) {
        throw error;
    }
}

/**
 * Role-scoped single-ticket fetch. Customer only their own; agent only
 * one assigned to them; manager/admin any ticket in their company.
 * Anyone reaching outside their scope gets a clean refusal, not the
 * ticket's data and not a generic crash.
 */
const getTicket = async (user: { id: string; role: string; companyId: string }, ticketId: string) => {
    try {
        const ticket = await ticketRepo.findById(ticketId);
        if (!ticket || ticket.companyId !== user.companyId) throw ticketResponse.TICKET_NOT_FOUND;

        if (user.role === Role.customer && ticket.customerId !== user.id) {
            throw ticketResponse.NOT_YOUR_TICKET;
        }
        if (user.role === Role.companyAgent && ticket.agentId !== user.id) {
            throw ticketResponse.NOT_YOUR_TICKET;
        }

        return ticket;
    } catch (error) {
        throw error;
    }
}

const listTickets = async (
    user: { id: string; role: string; companyId: string },
    status?: "open" | "assigned" | "in_progress" | "resolved"
) => {
    try {
        if (user.role === Role.customer) {
            return await ticketRepo.findAll({ companyId: user.companyId, customerId: user.id, status } as any);
        }
        if (user.role === Role.companyAgent) {
            return await ticketRepo.findAll({ companyId: user.companyId, agentId: user.id, status } as any);
        }
        return await ticketRepo.findAll({ companyId: user.companyId, status }as any);
    } catch (error) {
        throw error;
    }
}

/**
 * Manager/admin only. Moves a ticket to a different agent — including an
 * agent in a DIFFERENT category if needed, since category is just a
 * routing attribute set once at creation, never a constraint on who can
 * hold the ticket afterward.
 *
 * Reassigning to a NEW agent forces status back to "assigned": the new
 * agent hasn't done anything yet, so leaving status at "in_progress"
 * would misrepresent reality. Reassigning to the SAME agent (a no-op
 * correction) leaves status untouched, since their progress is real.
 *
 * The PREVIOUS agent is included in the socket payload so their queue
 * view can remove the ticket live, the same instant the new agent's
 * queue gains it — matching the spec's "leaves one agent's queue and
 * lands in another's instantly."
 */
const reassignTicket = async (companyId: string, ticketId: string, newAgentId: string) => {
    try {
        const ticket = await ticketRepo.findById(ticketId);
        if (!ticket || ticket.companyId !== companyId) throw ticketResponse.TICKET_NOT_FOUND;
        if (ticket.status === "resolved") throw ticketResponse.TICKET_ALREADY_RESOLVED;

        const agent = await userService.findOne({ id: newAgentId, companyId, role: Role.companyAgent });
        if (!agent) throw ticketResponse.AGENT_NOT_FOUND;

        const previousAgentId = ticket.agentId;
        const isSameAgent = previousAgentId === newAgentId;

        if (!isSameAgent) {
            await ticketRepo.updateTicket(ticketId, { agentId: newAgentId, status: "assigned" });
        }

        emitTicketReassigned({
            ticketId,
            companyId,
            customerId: ticket.customerId,
            agentId: newAgentId,
            status: isSameAgent ? ticket.status : "assigned",
            priority: ticket.priority,
            previousAgentId: isSameAgent ? null : previousAgentId,
        });

        return ticketResponse.TICKET_REASSIGNED_SUCCESSFULLY;
    } catch (error) {
        throw error;
    }
}

/**
 * Agent-only, and only the CURRENTLY assigned agent. Manually flips
 * Assigned -> In Progress. No auto-trigger — a deliberate action.
 */
const startProgress = async (agentId: string, ticketId: string) => {
    try {
        const ticket = await ticketRepo.findById(ticketId);
        if (!ticket || ticket.agentId !== agentId) throw ticketResponse.NOT_YOUR_TICKET;

        if (ticket.status === "resolved") throw ticketResponse.TICKET_ALREADY_RESOLVED;
        if (ticket.status === "in_progress") throw ticketResponse.TICKET_ALREADY_IN_PROGRESS;
        if (ticket.status === "open") throw ticketResponse.TICKET_NOT_ASSIGNED_YET;

        await ticketRepo.updateTicket(ticketId, { status: "in_progress" });

        emitTicketStatusChanged({
            ticketId,
            companyId: ticket.companyId,
            customerId: ticket.customerId,
            agentId: ticket.agentId,
            status: "in_progress",
            priority: ticket.priority,
        });

        return ticketResponse.STARTED_PROGRESS_SUCCESSFULLY;
    } catch (error) {
        throw error;
    }
}

/**
 * Agent-only, only the currently assigned agent. Requires the ticket to
 * already be in_progress — resolving straight from "assigned" would mean
 * the customer never went through an actual exchange, which the spec
 * frames as the heart of the product. resolvedAt is stamped for the
 * resolution email and the manager's reporting.
 */
const resolveTicket = async (agentId: string, ticketId: string) => {
    try {
        const ticket = await ticketRepo.findById(ticketId);
        if (!ticket || ticket.agentId !== agentId) throw ticketResponse.NOT_YOUR_TICKET;

        if (ticket.status === "resolved") throw ticketResponse.TICKET_ALREADY_RESOLVED;
        if (ticket.status !== "in_progress") throw ticketResponse.CANNOT_RESOLVE_UNSTARTED_TICKET;

        await ticketRepo.updateTicket(ticketId, { status: "resolved", resolvedAt: new Date() });

        emitTicketStatusChanged({
            ticketId,
            companyId: ticket.companyId,
            customerId: ticket.customerId,
            agentId: ticket.agentId,
            status: "resolved",
            priority: ticket.priority,
        });

        return ticketResponse.TICKET_RESOLVED_SUCCESSFULLY;
    } catch (error) {
        throw error;
    }
}

/**
 * Agent or manager/admin only. NEVER auto-triggered by a customer
 * message — always a deliberate staff action. Lands back in
 * "in_progress" (not "open"/"assigned") since it's the same agent
 * picking the same ticket back up, not a fresh unstarted assignment.
 */
const reopenTicket = async (user: { id: string; role: string }, ticketId: string) => {
    try {
        const ticket = await ticketRepo.findById(ticketId);
        if (!ticket) throw ticketResponse.TICKET_NOT_FOUND;

        if (user.role === Role.companyAgent && ticket.agentId !== user.id) {
            throw ticketResponse.NOT_YOUR_TICKET;
        }

        if (ticket.status !== "resolved") throw ticketResponse.TICKET_NOT_RESOLVED_YET;

        await ticketRepo.updateTicket(ticketId, { status: "in_progress", resolvedAt: null });

        emitTicketStatusChanged({
            ticketId,
            companyId: ticket.companyId,
            customerId: ticket.customerId,
            agentId: ticket.agentId,
            status: "in_progress",
            priority: ticket.priority,
        });

        return ticketResponse.TICKET_REOPENED_SUCCESSFULLY;
    } catch (error) {
        throw error;
    }
}

/**
 * Customer-only, only the ticket's own customer. Requires resolved
 * status. One rating per ticket — re-rating an already-rated ticket is
 * rejected, not silently overwritten.
 */
const rateTicket = async (customerId: string, ticketId: string, rating: number) => {
    try {
        const ticket = await ticketRepo.findById(ticketId);
        if (!ticket || ticket.customerId !== customerId) throw ticketResponse.NOT_YOUR_TICKET;

        if (ticket.status !== "resolved") throw ticketResponse.RATING_REQUIRES_RESOLVED_TICKET;
        if (ticket.rating !== null) throw ticketResponse.TICKET_ALREADY_RATED;

        await ticketRepo.updateTicket(ticketId, { rating });

        emitTicketRated({
            ticketId,
            companyId: ticket.companyId,
            customerId,
            agentId: ticket.agentId,
            status: ticket.status,
            priority: ticket.priority,
            rating,
        });

        return ticketResponse.RATED_SUCCESSFULLY;
    } catch (error) {
        throw error;
    }
}

/**
 * Manager/admin only. Priority is a separate axis from status — this is
 * how escalation is represented, and it never touches the status state
 * machine at all.
 */
const updatePriority = async (companyId: string, ticketId: string, priority: "normal" | "high" | "urgent") => {
    try {
        const ticket = await ticketRepo.findById(ticketId);
        if (!ticket || ticket.companyId !== companyId) throw ticketResponse.TICKET_NOT_FOUND;

        await ticketRepo.updateTicket(ticketId, { priority });

        emitTicketPriorityChanged({
            ticketId,
            companyId,
            customerId: ticket.customerId,
            agentId: ticket.agentId,
            status: ticket.status,
            priority,
        });

        return ticketResponse.PRIORITY_UPDATED_SUCCESSFULLY;
    } catch (error) {
        throw error;
    }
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