import categoryRepo from "./category.repo.js";
import { categoryResponse } from "./category.response.js";
import type { CategoryCreate, CategoryUpdate } from "./category.types.js";

type CategoryServiceResult = { statusCode: number; message: string };
type CategoryDTO = { id: string; name: string; companyId: string };

const createCategory = async (
    companyId: string,
    input: CategoryCreate
): Promise<CategoryServiceResult & { data: CategoryDTO }> => {
    const categoryExists = await categoryRepo.findOneCategory({
        name: input.name,
        companyId,
    });
    if (categoryExists) throw categoryResponse.CATEGORY_ALREADY_EXISTS;

    try {
        const category = await categoryRepo.createCategory({
            name: input.name,
            companyId,
        });
        return {
            ...categoryResponse.CATEGORY_CREATED_SUCCESSFULLY,
            data: category,
        };
    } catch (error) {
        throw categoryResponse.CATEGORY_CREATION_FAIL;
    }
}

const getAllCategories = async (companyId: string): Promise<CategoryDTO[]> => {
    try {
        return await categoryRepo.findAllCategories(companyId);
    } catch (error) {
        throw error;
    }
}

const getOneCategory = async (companyId: string, id: string): Promise<CategoryDTO> => {
    const category = await categoryRepo.findOneCategory({ id, companyId });
    if (!category) throw categoryResponse.CATEGORY_NOT_FOUND;
    return category;
}

const updateCategory = async (
    companyId: string,
    id: string,
    input: CategoryUpdate
): Promise<CategoryServiceResult> => {

    const category = await categoryRepo.findOneCategory({ id, companyId });
    if (!category) throw categoryResponse.CATEGORY_NOT_FOUND;

    if (input.name) {
        const duplicate = await categoryRepo.findOneCategory({ name: input.name, companyId });
        if (duplicate && duplicate.id !== id) throw categoryResponse.CATEGORY_ALREADY_EXISTS;
    }

    try {
        await categoryRepo.updateCategory(id, { name: input.name ?? category.name });
        return categoryResponse.CATEGORY_UPDATED_SUCCESSFULLY;
    } catch (error) {
        throw categoryResponse.CATEGORY_UPDATION_FAIL;
    }
}


const deleteCategory = async (companyId: string, id: string): Promise<CategoryServiceResult> => {
    const category = await categoryRepo.findOneCategory({ id, companyId });
    if (!category) throw categoryResponse.CATEGORY_NOT_FOUND;

    const agentCount = await categoryRepo.countAgentsInCategory(id);
    if (agentCount > 0) throw categoryResponse.CATEGORY_HAS_AGENTS_ASSIGNED;

    try {
        await categoryRepo.deleteCategory(id);
        return categoryResponse.CATEGORY_DELETED_SUCCESSFULLY;
    } catch (error) {
       
        throw categoryResponse.CATEGORY_DELETION_FAIL;
    }
}

export default {
    createCategory,
    getAllCategories,
    getOneCategory,
    updateCategory,
    deleteCategory,
}