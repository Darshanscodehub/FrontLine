import { Server as SocketIOServer } from "socket.io";
import type { Server as HTTPServer } from "node:http";
import jwt from "jsonwebtoken";

// Same secret/verify your HTTP auth middleware uses for access tokens.
// Confirm this import path matches your actual jwt.helper.js exports —
// assuming a `verifyAccessToken` export based on the
// generateAccessToken/generateRefreshToken pair seen in auth.service.ts.
import { verifyAccessToken } from "../utilities/jwt.helper.js";

export interface SocketUser {
    id: string;
    role: string;
    companyId: string;
}

let io: SocketIOServer | null = null;

/**
 * Initializes Socket.IO on the existing HTTP server (shares the same
 * port as the REST API — no separate server/port to manage).
 *
 * Auth: JWT passed in the handshake, the same access token used for HTTP
 * requests. Connections without a valid token are rejected outright —
 * there's no "connect first, authenticate later" window.
 *
 * Room strategy on connect:
 *  - company:{companyId}   -> companyAdmin / companyManager join this,
 *                              see every ticket event company-wide
 *  - agent:{userId}         -> companyAgent joins their own room, sees
 *                              events for tickets assigned to them
 *  - customer:{userId}      -> customer joins their own room, sees
 *                              events for their own tickets
 * A ticket-specific room (`ticket:{ticketId}`) is joined on demand when a
 * client opens that ticket's conversation view (see ticket:join below),
 * so live message exchange only broadcasts to people actually looking at
 * that ticket, not the whole company room.
 */
export function initSocket(httpServer: HTTPServer): SocketIOServer {
    io = new SocketIOServer(httpServer, {
        cors: { origin: "*" }, // tighten to your actual frontend origin in production
    });

    io.use((socket, next) => {
        const token = socket.handshake.auth?.token as string | undefined;
        if (!token) {
            return next(new Error("No token found"));
        }
        try {
            const payload = verifyAccessToken(token) as SocketUser;
            socket.data.user = payload;
            next();
        } catch (err) {
            next(new Error("Unauthorized request"));
        }
    });

    io.on("connection", (socket) => {
        const user = socket.data.user as SocketUser;

        if (user.role === "companyAdmin" || user.role === "companyManager") {
            socket.join(`company:${user.companyId}`);
        }
        if (user.role === "companyAgent") {
            socket.join(`agent:${user.id}`);
        }
        if (user.role === "customer") {
            socket.join(`customer:${user.id}`);
        }

        socket.on("ticket:join", (ticketId: string) => {
            socket.join(`ticket:${ticketId}`);
        });

        socket.on("ticket:leave", (ticketId: string) => {
            socket.leave(`ticket:${ticketId}`);
        });
    });

    return io;
}

export function getIO(): SocketIOServer {
    if (!io) {
        throw new Error("Socket.IO not initialized — call initSocket() before getIO().");
    }
    return io;
}