import { agentCategorySchema } from "./agentCategory.schema.js";
import type { AgentCategory, AgentCategoryCreate } from "./agentCategory.types.js";

const create = async (data: AgentCategoryCreate) => agentCategorySchema.create(data);

const removeAgentById = async (agentId: string) =>
    agentCategorySchema.destroy({ where: { agentId } });

const countAgentInCategory = async (categoryId: string) =>
    agentCategorySchema.count({ where: { categoryId } });


const findByAgentId = async (agentId: string) =>
    agentCategorySchema.findOne({ where: { agentId } });

export default {
    create,
    removeAgentById,
    countAgentInCategory,
    findByAgentId,
}