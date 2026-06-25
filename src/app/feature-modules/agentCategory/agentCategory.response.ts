export const agentCategoryResponse: Record<
  | "AGENT_ASSIGNED_SUCCESSFULLY"
  | "AGENT_REASSIGNED_SUCCESSFULLY"
  | "AGENT_ASSIGNMENT_FAIL"
  | "AGENT_NOT_FOUND"
  | "CATEGORY_NOT_FOUND"
  | "AGENT_NOT_IN_THIS_COMPANY"
  | "CATEGORY_NOT_IN_THIS_COMPANY"
  | "AGENT_HAS_NO_CATEGORY"
  | "UNASSIGNED_SUCCESSFULLY",
  {
    statusCode: number;
    message: string;
  }
> = {
  AGENT_ASSIGNED_SUCCESSFULLY: {
    statusCode: 200,
    message: "Agent assigned to category successfully.",
  },
  AGENT_REASSIGNED_SUCCESSFULLY: {
    statusCode: 200,
    message: "Agent moved to the new category successfully.",
  },
  AGENT_ASSIGNMENT_FAIL: {
    statusCode: 500,
    message: "Agent category assignment failed.",
  },
  AGENT_NOT_FOUND: {
    statusCode: 404,
    message: "Agent not found.",
  },
  CATEGORY_NOT_FOUND: {
    statusCode: 404,
    message: "Category not found.",
  },
  AGENT_NOT_IN_THIS_COMPANY: {
    statusCode: 403,
    message: "This agent does not belong to your company.",
  },
  CATEGORY_NOT_IN_THIS_COMPANY: {
    statusCode: 403,
    message: "This category does not belong to your company.",
  },
  AGENT_HAS_NO_CATEGORY: {
    statusCode: 404,
    message: "This agent is not currently assigned to any category.",
  },
  UNASSIGNED_SUCCESSFULLY: {
    statusCode: 204,
    message: "Agent removed from category successfully.",
  },
};