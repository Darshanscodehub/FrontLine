import { agentCategorySchema } from "../agentCategory/agentCategory.schema.js";
import ticketRepo from "./ticket.repo.js";

/**
 * Picks which agent a new ticket auto-assigns to, within a given
 * category, using least-active-ticket-load as the tie-break rule.
 *
 * Returns null if the category currently has ZERO agents assigned to it.
 * This is NOT an error — it's a real, expected outcome. The caller
 * (tickets.service.ts createTicket) must still create the ticket when
 * this returns null: a customer should never be blocked from filing just
 * because nobody happens to be staffed on that category yet. The ticket
 * lands with agentId = null and status = "open", which is exactly the
 * signal a manager's queue should treat as "needs manual assignment" —
 * see tickets.service.ts for how that's surfaced.
 */
export async function pickAgentForCategory(categoryId: string): Promise<string | null> {
    const agentLinks = await agentCategorySchema.findAll({ where: { categoryId } });

    if (agentLinks.length === 0) {
        return null;
    }

    const loads = await Promise.all(
        agentLinks.map(async (link) => ({
            agentId: link.agentId,
            load: await ticketRepo.countActiveTicketsForAgent(link.agentId),
        }))
    );

    loads.sort((a, b) => a.load - b.load);
    return loads[0]!.agentId;
}