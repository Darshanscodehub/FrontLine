"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("agent_categories", {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: Sequelize.UUIDV4,
      },

      agentId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      categoryId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "categories",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },

      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    // Enforces "single category per agent" as an APPLICATION rule today,
    // via a DB constraint: one agentId can only appear once in this table.
    // If that rule changes later, you drop this constraint — you don't
    // restructure the table or migrate a column off the users table.
    await queryInterface.addConstraint("agent_categories", {
      fields: ["agentId"],
      type: "unique",
      name: "unique_category_per_agent",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("agent_categories");
  },
};