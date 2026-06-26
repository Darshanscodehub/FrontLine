import { getIO } from "../connections/socket.connection.js";

/**
 * Every place tickets.service.ts changes a ticket, it calls one of these
 * instead of touching socket.io directly. Keeps the service layer
 * testable without a live socket server, and keeps "who gets notified
 * about what" defined in exactly one place.
 *
 * Broadcast targets for every event:
 *  - company:{companyId}   -> managers/admins always see everything
 *  - agent:{agentId}        -> the specific agent currently holding the
 *                              ticket (if any)
 *  - customer:{customerId}  -> the ticket's own customer
 * Matches the spec's "if the manager and an agent both have the queue
 * open, one acting changes what the other sees without them touching
 * anything" — every state change reaches every relevant party's queue
 * view, not just whoever triggered it.
 */

type TicketEventPayload = {
    ticketId: string;
    companyId: string;
    customerId: string;
    agentId: string | null;
    status: string;
    priority: string;
};

function broadcastToQueues(payload: TicketEventPayload, event: string) {
    const io = getIO();
    io.to(`company:${payload.companyId}`).emit(event, payload);
    io.to(`customer:${payload.customerId}`).emit(event, payload);
    if (payload.agentId) {
        io.to(`agent:${payload.agentId}`).emit(event, payload);
    }
}

export function emitTicketCreated(payload: TicketEventPayload) {
    broadcastToQueues(payload, "ticket:created");
}

export function emitTicketReassigned(payload: TicketEventPayload & { previousAgentId: string | null }) {
    const io = getIO();
    // The PREVIOUS agent needs to see the ticket disappear from their
    // queue live, same as the new agent needs to see it appear — per the
    // spec: "the moment it's reassigned, it leaves one agent's queue and
    // lands in another's instantly."
    if (payload.previousAgentId) {
        io.to(`agent:${payload.previousAgentId}`).emit("ticket:removed_from_queue", { ticketId: payload.ticketId });
    }
    broadcastToQueues(payload, "ticket:reassigned");
}

export function emitTicketStatusChanged(payload: TicketEventPayload) {
    broadcastToQueues(payload, "ticket:status_changed");
}

export function emitTicketPriorityChanged(payload: TicketEventPayload) {
    broadcastToQueues(payload, "ticket:priority_changed");
}

export function emitTicketRated(payload: TicketEventPayload & { rating: number }) {
    broadcastToQueues(payload, "ticket:rated");
}

/**
 * Live conversation messages — scoped ONLY to the ticket-specific room
 * (people who've opened that exact ticket), not the company-wide queue
 * room. Broadcasting every message to every manager's queue view would
 * be noisy and isn't what "live conversation" means in the spec; the
 * queue room cares about ticket-level state changes, not message content.
 */
export function emitTicketMessage(ticketId: string, message: unknown) {
    getIO().to(`ticket:${ticketId}`).emit("ticket:message", message);
}