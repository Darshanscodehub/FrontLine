"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("messages", {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: Sequelize.UUIDV4,
      },

      ticketId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "tickets",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      senderId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      body: {
        type: DataTypes.TEXT,
        allowNull: false,
      },

      // Distinguishes a human-typed reply from one the Copilot drafted
      // and the agent sent on their behalf. Same conversation, same
      // permissions — but the UI/audit trail should be able to tell them
      // apart, since "Copilot drafted, agent approved" should stay visible.
      sentVia: {
        type: DataTypes.ENUM("user", "copilot"),
        allowNull: false,
        defaultValue: "user",
      },

      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    // The conversation view is "give me all messages for this ticket,
    // in order" — every single time, no exceptions. Index it directly.
    await queryInterface.addIndex("messages", ["ticketId", "createdAt"]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("messages");
  },
};