import type { Transaction } from "sequelize";
import type { Category } from "./category.types.js";
import { categorySchema } from "./category.schema.js";
import { agentCategorySchema } from "../agentCategory/agentCategory.schema.js";

const createCategory = (
    category: Pick<Category, "name" | "companyId">,
    transaction?: Transaction
) => categorySchema.create(category, { transaction: transaction ?? null });

const findOneCategory = (
    category: Partial<Category>,
    transaction?: Transaction
) => categorySchema.findOne({ where: category, transaction: transaction ?? null });


const findAllCategories = (companyId: string) =>
    categorySchema.findAll({ where: { companyId } });

const updateCategory = (
    id: string,
    category: Pick<Category, "name">,
    transaction?: Transaction
) => categorySchema.update(category, { where: { id }, transaction: transaction ?? null });

const deleteCategory = (id: string, transaction?: Transaction) =>
    categorySchema.destroy({ where: { id }, transaction: transaction ?? null });

const countAgentsInCategory = (categoryId: string) =>
    agentCategorySchema.count({ where: { categoryId } });

export default {
    createCategory,
    findOneCategory,
    findAllCategories,
    updateCategory,
    deleteCategory,
    countAgentsInCategory,
}