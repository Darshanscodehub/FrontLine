"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("tickets", {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: Sequelize.UUIDV4,
      },

      companyId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "companies",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      customerId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      // Set once at creation by the customer. Never changes afterward —
      // it's a routing/filing attribute, NOT a constraint on who can hold
      // the ticket. Reassignment never checks this field.
      categoryId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "categories",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT", // don't let a category vanish while tickets still reference it
      },

      // Nullable ONLY for the edge case: category had zero agents at
      // creation time, so auto-assign had nobody to assign to. Ticket is
      // created anyway (customer is never blocked from filing) and sits
      // in status "open" until a manager manually assigns someone.
      agentId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },

      subject: {
        type: DataTypes.TEXT,
        allowNull: false,
      },

      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },

      // Fixed, not dynamic — four values only, by design decision.
      status: {
        type: DataTypes.ENUM("open", "assigned", "in_progress", "resolved"),
        allowNull: false,
        defaultValue: "open",
      },

      // Separate from status. This is how escalation is represented —
      // a manager raises priority without touching the status lifecycle.
      priority: {
        type: DataTypes.ENUM("normal", "high", "urgent"),
        allowNull: false,
        defaultValue: "normal",
      },

      rating: {
        type: DataTypes.INTEGER,
        allowNull: true, // only present after resolution + customer rates it
        validate: {
          min: 1,
          max: 5,
        },
      },

      resolvedAt: {
        type: DataTypes.DATE,
        allowNull: true,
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

    // Every query you'll run constantly: "give me this agent's queue",
    // "give me this customer's tickets", "give me the manager's live queue
    // filtered by status". Index the columns those queries filter on.
    await queryInterface.addIndex("tickets", ["agentId", "status"]);
    await queryInterface.addIndex("tickets", ["customerId"]);
    await queryInterface.addIndex("tickets", ["companyId", "status"]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("tickets");
  },
};