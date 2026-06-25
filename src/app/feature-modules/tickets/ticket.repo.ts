import type { Transaction } from "sequelize";
import { Op } from "sequelize";
import { ticketSchema } from "./ticket.schema.js";

export type TicketDTO = {
    id: string;
    companyId: string;
    customerId: string;
    categoryId: string;
    agentId: string | null;
    subject: string;
    description: string;
    status: "open" | "assigned" | "in_progress" | "resolved";
    priority: "normal" | "high" | "urgent";
    rating: number | null;
    resolvedAt: Date | null;
};

const toDTO = (row: ticketSchema): TicketDTO => ({
    id: row.id,
    companyId: row.companyId,
    customerId: row.customerId,
    categoryId: row.categoryId,
    agentId: row.agentId,
    subject: row.subject,
    description: row.description,
    status: row.status,
    priority: row.priority,
    rating: row.rating,
    resolvedAt: row.resolvedAt,
});

const create = async (
    data: {
        companyId: string;
        customerId: string;
        categoryId: string;
        agentId: string | null;
        subject: string;
        description: string;
        status: TicketDTO["status"];
    },
    transaction?: Transaction
): Promise<TicketDTO> => {
    const row = await ticketSchema.create(data, { transaction: transaction ?? null });
    return toDTO(row);
}

const findById = async (id: string, transaction?: Transaction): Promise<TicketDTO | null> => {
    const row = await ticketSchema.findOne({ where: { id }, transaction: transaction ?? null });
    return row ? toDTO(row) : null;
}

// Role-scoped listing. Exactly one of customerId/agentId should be passed
// by the service layer depending on who's asking — a manager passes
// neither (sees the whole company's queue), a customer always passes
// their own customerId, an agent always passes their own agentId. This
// repo function doesn't decide who's allowed to see what; the service
// layer decides which filter to apply.
const findAll = async (filter: {
    companyId: string;
    customerId?: string;
    agentId?: string;
    status?: TicketDTO["status"];
}): Promise<TicketDTO[]> => {
    const where: any = { companyId: filter.companyId };
    if (filter.customerId) where.customerId = filter.customerId;
    if (filter.agentId) where.agentId = filter.agentId;
    if (filter.status) where.status = filter.status;

    const rows = await ticketSchema.findAll({ where, order: [["createdAt", "DESC"]] });
    return rows.map(toDTO);
}

// Used by auto-assign's load-balance rule: how many open tickets does
// this agent currently have. "Open" here means not yet resolved — open,
// assigned, or in_progress all count as active load.
const countActiveTicketsForAgent = (agentId: string) =>
    ticketSchema.count({
        where: {
            agentId,
            status: { [Op.ne]: "resolved" },
        },
    });

const update = async (
    id: string,
    data: Partial<{
        agentId: string | null;
        status: TicketDTO["status"];
        priority: TicketDTO["priority"];
        rating: number;
        resolvedAt: Date | null;
    }>,
    transaction?: Transaction
) => ticketSchema.update(data, { where: { id }, transaction: transaction ?? null });

export default {
    create,
    findById,
    findAll,
    countActiveTicketsForAgent,
    update,
}