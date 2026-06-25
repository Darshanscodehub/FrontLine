import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes } from "sequelize";
import { sequelize } from "../../connections/pg.connection.js";

export class ticketSchema extends Model<InferAttributes<ticketSchema>, InferCreationAttributes<ticketSchema>> {
    declare id: CreationOptional<string>;
    declare companyId: string;
    declare customerId: string;
    declare categoryId: string;
    declare agentId: CreationOptional<string | null>;
    declare subject: string;
    declare description: string;
    declare status: CreationOptional<"open" | "assigned" | "in_progress" | "resolved">;
    declare priority: CreationOptional<"normal" | "high" | "urgent">;
    declare rating: CreationOptional<number | null>;
    declare resolvedAt: CreationOptional<Date | null>;
}

ticketSchema.init({
    id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
    },
    companyId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    customerId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    categoryId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    agentId: {
        type: DataTypes.UUID,
        allowNull: true,
    },
    subject: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    status: {
        type: DataTypes.ENUM("open", "assigned", "in_progress", "resolved"),
        allowNull: false,
        defaultValue: "open",
    },
    priority: {
        type: DataTypes.ENUM("normal", "high", "urgent"),
        allowNull: false,
        defaultValue: "normal",
    },
    rating: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    resolvedAt: {
        type: DataTypes.DATE,
        allowNull: true,
    },
}, {
    sequelize,
    tableName: "tickets",
    timestamps: true, // createdAt/updatedAt exist on this table per migration 005
})