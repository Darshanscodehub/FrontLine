import { agentCategorySchema } from "../agentCategory/agentCategory.schema.js";
import ticketRepo from "./ticket.repo.js";

/**
 * Picks the agent to auto-assign a new ticket to, within a given category,
 * by least active-ticket load. Returns null if the category currently has
 * zero agents — that's NOT an error condition here, it's a legitimate
 * outcome the caller (ticket.service.ts) handles by creating the ticket
 * with agentId = null and status = "open", surfacing it for a manager to
 * assign manually instead of blocking ticket creation.
 */
export async function pickAgentForCategory(categoryId: string): Promise<string | null> {
    const agentLinks = await agentCategorySchema.findAll({ where: { categoryId } });
    if (agentLinks.length === 0) return null;

    const loads = await Promise.all(
        agentLinks.map(async (link) => ({
            agentId: link.agentId,
            load: await ticketRepo.countActiveTicketsForAgent(link.agentId),
        }))
    );

    loads.sort((a, b) => a.load - b.load);
    return loads[0]?.agentId as string;
}