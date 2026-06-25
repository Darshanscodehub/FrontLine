import agentCategoryRepo from "./agentCategory.repo.js";
import categoryRepo from "../category/category.repo.js";
import userRepo from "../user/user.repo.js";
import { agentCategoryResponse } from "./agentCategory.response.js";
import { Role } from "../user/user.types.js";

type AgentCategoryResult = { statusCode: number; message: string };

/**
 * Assigns an agent to a category. If the agent already has a category,
 * this moves them — old row removed, new row created — rather than
 * erroring, since "assign" and "reassign" are the same operation from the
 * data's perspective: an agent has at most one category, period.
 *
 * Both agent and category are checked against the requester's own
 * companyId before anything is written — a manager from company A must
 * never be able to assign company B's agent into company A's category,
 * or vice versa.
 */
const assignAgentToCategory = async (
    companyId: string,
    agentId: string,
    categoryId: string
): Promise<AgentCategoryResult> => {
    const agent = await userRepo.findOne({ id: agentId, role: Role.companyAgent });
    if (!agent) throw agentCategoryResponse.AGENT_NOT_FOUND;
    if (agent.companyId !== companyId) throw agentCategoryResponse.AGENT_NOT_IN_THIS_COMPANY;

    const category = await categoryRepo.findOneCategory({ id: categoryId });
    if (!category) throw agentCategoryResponse.CATEGORY_NOT_FOUND;
    if (category.companyId !== companyId) throw agentCategoryResponse.CATEGORY_NOT_IN_THIS_COMPANY;

    const existing = await agentCategoryRepo.findByAgentId(agentId);

    try {
        if (existing) {
            await agentCategoryRepo.removeByAgentId(agentId);
            await agentCategoryRepo.create({ agentId, categoryId });
            return agentCategoryResponse.AGENT_REASSIGNED_SUCCESSFULLY;
        }
        await agentCategoryRepo.create({ agentId, categoryId });
        return agentCategoryResponse.AGENT_ASSIGNED_SUCCESSFULLY;
    } catch (error) {
        throw agentCategoryResponse.AGENT_ASSIGNMENT_FAIL;
    }
}

const getAgentCategory = async (companyId: string, agentId: string) => {
    const agent = await userRepo.findOne({ id: agentId, role: Role.companyAgent });
    if (!agent) throw agentCategoryResponse.AGENT_NOT_FOUND;
    if (agent.companyId !== companyId) throw agentCategoryResponse.AGENT_NOT_IN_THIS_COMPANY;

    const assignment = await agentCategoryRepo.findByAgentId(agentId);
    if (!assignment) throw agentCategoryResponse.AGENT_HAS_NO_CATEGORY;
    return assignment;
}

const removeAgentFromCategory = async (
    companyId: string,
    agentId: string
): Promise<AgentCategoryResult> => {
    const agent = await userRepo.findOne({ id: agentId, role: Role.companyAgent });
    if (!agent) throw agentCategoryResponse.AGENT_NOT_FOUND;
    if (agent.companyId !== companyId) throw agentCategoryResponse.AGENT_NOT_IN_THIS_COMPANY;

    const existing = await agentCategoryRepo.findByAgentId(agentId);
    if (!existing) throw agentCategoryResponse.AGENT_HAS_NO_CATEGORY;

    await agentCategoryRepo.removeByAgentId(agentId);
    return agentCategoryResponse.UNASSIGNED_SUCCESSFULLY;
}

export default {
    assignAgentToCategory,
    getAgentCategory,
    removeAgentFromCategory,
}