import { sequelize } from "../../connections/pg.connection.js";
import { hashPassword } from "../../utilities/hash.password.js";
import companyRepo from "./company.repo.js";
import userRepo from "../user/user.repo.js";
import { companyResponse } from "./company.response.js";
import { companySchema } from "./company.schema.js";
import { Role } from "../user/user.types.js";
import type { Company, CompanyOnboard } from "./company.types.js";

type CreateCompanyResult = {
    statusCode: number;
    message: string;
    data: {
        company: { id: string; name: string };
        admin: { id: string; name: string; email: string; role: Role };
    };
};


const createCompany = async (input: CompanyOnboard): Promise<CreateCompanyResult> => {
  
    const companyExists = await companyRepo.findOneCompany({ name: input.name });
    if (companyExists) throw companyResponse.COMPANY_ALREADY_EXISTS;

    const adminExists = await userRepo.findOne({ email: input.admin.email });
    if (adminExists) throw companyResponse.ADMIN_EMAIL_ALREADY_EXISTS;

    const hashedPassword = await hashPassword(input.admin.password);

    try {
        const { company, admin } = await sequelize.transaction(async (t) => {
            const company = await companyRepo.createCompany({ name: input.name }, t);

            const admin = await userRepo.create(
                {
                    name: input.admin.name,
                    email: input.admin.email,
                    password: hashedPassword,
                    role: Role.companyAdmin,
                    companyId: company.id,
                    passwordVersion: 0
                },
                t
            );

            return { company, admin };
        });

        return {
            ...companyResponse.COMPANY_CREATED_SUCCESSFULLY,
            data: {
                company: { id: company.id, name: company.name },
                admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
            },
        };
    } catch (error) {
        if ((error as any)?.name === "SequelizeUniqueConstraintError") {
            throw companyResponse.ADMIN_EMAIL_ALREADY_EXISTS;
        }
        throw companyResponse.COMPANY_CREATION_FAIL;
    }
}

const updateCompany = async(id: Pick<Company, "id">, company: Pick<Company, "name">) => {
    try {
        const companyExists = await companyRepo.findOneCompany(id)
        if(!companyExists) throw companyResponse.COMPANY_NOT_FOUND;
        const updatedCompany = await companyRepo.updateCompany(id, company);
        return companyResponse.COMPANY_UPDATED_SUCCESSFULLY
    } catch (error) {
        throw error
    }
}

const getAllCompany = async () => {
    try {
        const companyData = await companyRepo.findAllCompany();
        return companyData;
    } catch (error) {
        throw error
    }
}

const getOneCompany = async(company: Partial<Company>) => {
    try {
        const companyData = await companyRepo.findOneCompany(company);
        return companyData;
    } catch (error) {
        throw error
    }
}

const deleteCompany = async (companyId: Pick<Company, "id">) => {
    try {
        const companyExists = await companyRepo.findOneCompany(companyId);
        if(!companyExists) throw companyResponse.COMPANY_NOT_FOUND;
        await companyRepo.deleteCompany(companyId);
        return companyResponse.COMPANY_DELETED_SUCCESSFULLY
    } catch (error) {
        throw error;
    }
}

export default{
    createCompany,
    updateCompany,
    deleteCompany,
    getAllCompany,
    getOneCompany,
}