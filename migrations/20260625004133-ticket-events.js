"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("ticket_events", {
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

      // Who caused this event. Nullable so a system-generated event
      // (e.g. an automated SLA timeout, if you ever add one) doesn't
      // need a fake user — but for everything in the current spec,
      // this will always be set (it's either an agent, a manager, or
      // an agent acting via the Copilot).
      actorId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },

      // How the action was actually carried out. This is the field that
      // makes "Copilot action shows up everywhere exactly as if the agent
      // had done it" auditable: same actorId either way, but you can still
      // tell direct clicks apart from Copilot-driven ones if you need to.
      actorChannel: {
        type: DataTypes.ENUM("direct", "copilot"),
        allowNull: false,
        defaultValue: "direct",
      },

      eventType: {
        type: DataTypes.ENUM(
          "created",
          "assigned",
          "reassigned",
          "status_changed",
          "priority_changed",
          "resolved",
          "reopened",
          "rated"
        ),
        allowNull: false,
      },

      // Free-form snapshot of what changed, e.g.
      // { from: "agent_a", to: "agent_b" } or { from: "normal", to: "high" }.
      // Keeps this table generic across all event types instead of needing
      // a dozen nullable columns for every possible field that could change.
      metadata: {
        type: DataTypes.JSONB,
        allowNull: true,
      },

      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("ticket_events", ["ticketId", "createdAt"]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("ticket_events");
  },
};