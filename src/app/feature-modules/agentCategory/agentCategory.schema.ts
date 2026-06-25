import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes } from "sequelize";
import { sequelize } from "../../connections/pg.connection.js";

// NOTE: this is the model for the agent_categories join table only.
// The full module (repo/service/routes for assigning an agent to a
// category) is NOT built yet — this file exists so category.repo.ts's
// countAgentsInCategory query has something to import. Build out the
// rest of this module (agentCategory.repo.ts, .service.ts, .routes.ts)
// as a separate, deliberate next step — don't let it grow accidentally
// inside the category module.
export class agentCategorySchema extends Model<InferAttributes<agentCategorySchema>, InferCreationAttributes<agentCategorySchema>> {
    declare id: CreationOptional<string>;
    declare agentId: string;
    declare categoryId: string;
}

agentCategorySchema.init({
    id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
    },
    agentId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    categoryId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
}, {
    sequelize,
    tableName: "agent_categories",
    timestamps: false,
})