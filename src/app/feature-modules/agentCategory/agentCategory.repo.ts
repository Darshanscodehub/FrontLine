import type { Transaction } from "sequelize";
import { agentCategorySchema } from "./agentCategory.schema.js";

// Plain DTO — never let the raw Sequelize instance escape this file.
type AgentCategoryDTO = { id: string; agentId: string; categoryId: string };

const toDTO = (row: agentCategorySchema): AgentCategoryDTO => ({
    id: row.id,
    agentId: row.agentId,
    categoryId: row.categoryId,
});

const findByAgentId = async (
    agentId: string,
    transaction?: Transaction
): Promise<AgentCategoryDTO | null> => {
    const row = await agentCategorySchema.findOne({
        where: { agentId },
        transaction: transaction ?? null,
    });
    return row ? toDTO(row) : null;
}

const create = async (
    data: { agentId: string; categoryId: string },
    transaction?: Transaction
): Promise<AgentCategoryDTO> => {
    const row = await agentCategorySchema.create(data, { transaction: transaction ?? null });
    return toDTO(row);
}

// "Single category per agent" is enforced at the DB level by a unique
// constraint on agentId (see migration 004). Reassigning an agent to a
// different category is therefore delete-the-old-row-then-create-the-new-
// one, not an update — keeps the unique constraint meaningful and avoids
// needing a separate upsert path.
const removeByAgentId = (agentId: string, transaction?: Transaction) =>
    agentCategorySchema.destroy({ where: { agentId }, transaction: transaction ?? null });

const countInCategory = (categoryId: string) =>
    agentCategorySchema.count({ where: { categoryId } });

export default {
    findByAgentId,
    create,
    removeByAgentId,
    countInCategory,
}