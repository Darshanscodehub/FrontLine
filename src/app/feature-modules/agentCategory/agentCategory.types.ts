import z from "zod";

export const ZAgentCategory = z.object({
    id: z.uuid(),
    agentId: z.uuid(),
    categoryId: z.uuid(),
})

// Assigning an agent to a category — agentId comes from the route param
// (:agentId), categoryId is the only thing the body needs to carry.
export const ZAssignAgentCategory = z.object({
    categoryId: z.uuid(),
})

export type AgentCategory = z.infer<typeof ZAgentCategory>
export type AssignAgentCategory = z.infer<typeof ZAssignAgentCategory>