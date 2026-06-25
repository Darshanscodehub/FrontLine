import z from "zod";

export const ZCategory = z.object({
    id: z.uuid(),
    name: z.string().min(1, "Category name is required."),
    companyId: z.uuid(),
})

export const ZCategoryCreate = ZCategory.omit({
    id: true,
    companyId: true,
})

export const ZCategoryUpdate = z.object({
    name: z.string().min(1, "Category name is required.").optional(),
})

export type Category = z.infer<typeof ZCategory>
export type CategoryCreate = z.infer<typeof ZCategoryCreate>
export type CategoryUpdate = z.infer<typeof ZCategoryUpdate>