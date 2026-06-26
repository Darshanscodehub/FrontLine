import { Op } from "sequelize";
import { ticketSchema } from "./tickets.schema.js";
import type { Ticket } from "./tickets.types.js";

const createTicket = (data: {
    companyId: string;
    customerId: string;
    categoryId: string;
    agentId: string | null;
    subject: string;
    description: string;
    status: "open" | "assigned";
}) => ticketSchema.create(data);

const findById = (id: string) => ticketSchema.findOne({ where: { id } });

// Scoped listing. Exactly one of customerId/agentId is passed by the
// service depending on who's asking — neither for a manager (full
// company queue), customerId for a customer, agentId for an agent.
const findAll = (filter: {
    companyId: string;
    customerId?: string;
    agentId?: string;
    status?: Ticket["status"];
}) => {
    const where: any = { companyId: filter.companyId };
    if (filter.customerId) where.customerId = filter.customerId;
    if (filter.agentId) where.agentId = filter.agentId;
    if (filter.status) where.status = filter.status;
    return ticketSchema.findAll({ where, order: [["createdAt", "DESC"]] });
}

// Auto-assign's load-balance rule: how many active (not yet resolved)
// tickets does this agent currently hold.
const countActiveTicketsForAgent = (agentId: string) =>
    ticketSchema.count({
        where: {
            agentId,
            status: { [Op.ne]: "resolved" },
        },
    });

const updateTicket = (id: string, data: Partial<{
    agentId: string | null;
    status: Ticket["status"];
    priority: Ticket["priority"];
    rating: number;
    resolvedAt: Date | null;
}>) => ticketSchema.update(data, { where: { id } });

export default {
    createTicket,
    findById,
    findAll,
    countActiveTicketsForAgent,
    updateTicket,
}