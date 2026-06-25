"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("attachments", {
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

      // Nullable: an attachment can belong to the ticket itself (e.g. the
      // original screenshot filed with the ticket, before any conversation
      // exists yet) OR to a specific message in the conversation. If it's
      // tied to a message, this is set; if it's the initial ticket
      // attachment, this stays null and ticketId is the only link.
      messageId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "messages",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      uploadedById: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      fileName: {
        type: DataTypes.TEXT,
        allowNull: false,
      },

      // Storage path/URL/key — NOT the file bytes. Keep large binary data
      // out of Postgres; store it in disk/object storage and reference it.
      storagePath: {
        type: DataTypes.TEXT,
        allowNull: false,
      },

      mimeType: {
        type: DataTypes.TEXT,
        allowNull: false,
      },

      sizeBytes: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("attachments", ["ticketId"]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("attachments");
  },
};