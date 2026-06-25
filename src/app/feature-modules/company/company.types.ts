import z from "zod";
import { ZUser } from "../user/user.types.js";

export const ZCompany = z.object({
    id: z.uuid(),
    name: z.string()
})

export const ZCompanyAdminCreate = ZUser.omit({
    id: true,
    passwordVersion: true,
})

export const ZCompanyOnboardAdmin = ZCompanyAdminCreate.omit({
    companyId: true,
    role: true,
})
 
export const ZCompanyOnboard = z.object({
    name: z.string().min(1, "Company name is required."),
    admin: ZCompanyOnboardAdmin,
})

export const ZCompanyUpdate = z.object({
    id: z.uuid().optional(),
    name: z.string().optional()
});

export type Company = z.infer<typeof ZCompany>
export type CompanyAdminCreate = z.infer<typeof ZCompanyAdminCreate>
export type CompanyOnboard = z.infer<typeof ZCompanyOnboard>
