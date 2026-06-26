import { factoryRouter } from "../../routes/router.js";
import { Route } from "../../routes/routes.types.js";
import { ResponseHandler } from "../../utilities/response.handler.js";
import { body } from "../../utilities/validate.js";
import { Role } from "../user/user.types.js";
import ticketService from "./ticket.service.js";
import {
    ZTicketCreate,
    ZTicketReassign,
    ZTicketPriorityUpdate,
    ZTicketRate,
} from "./tickets.types.js";

const router = factoryRouter();

router.post("/create", [Role.customer], body(ZTicketCreate), async (req, res, next) => {
    try {
        const result = await ticketService.createTicket(req.user.company_id, req.user.id, req.body);
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

router.get("/all", [Role.customer, Role.companyAgent, Role.companyAdmin, Role.companyManager], async (req, res, next) => {
    try {
        const tickets = await ticketService.listTickets(
            { id: req.user.id, role: req.user.role, companyId: req.user.company_id },
            req.query.status as any
        );
        res.send(new ResponseHandler(tickets));
    } catch (error) {
        next(error);
    }
})

router.get("/:id", [Role.customer, Role.companyAgent, Role.companyAdmin, Role.companyManager], async (req, res, next) => {
    try {
        const ticket = await ticketService.getTicket(
            { id: req.user.id, role: req.user.role, companyId: req.user.company_id },
            req.params.id as string
        );
        res.send(new ResponseHandler(ticket));
    } catch (error) {
        next(error);
    }
})

router.patch("/:id/reassign", [Role.companyAdmin, Role.companyManager], body(ZTicketReassign), async (req, res, next) => {
    try {
        const result = await ticketService.reassignTicket(req.user.company_id, req.params.id as string, req.body.agentId);
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

router.patch("/:id/start", [Role.companyAgent], async (req, res, next) => {
    try {
        const result = await ticketService.startProgress(req.user.id, req.params.id as string);
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

router.patch("/:id/resolve", [Role.companyAgent], async (req, res, next) => {
    try {
        const result = await ticketService.resolveTicket(req.user.id, req.params.id as string);
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

router.patch("/:id/reopen", [Role.companyAgent, Role.companyAdmin, Role.companyManager], async (req, res, next) => {
    try {
        const result = await ticketService.reopenTicket(
            { id: req.user.id, role: req.user.role },
            req.params.id as string
        );
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

router.patch("/:id/priority", [Role.companyAdmin, Role.companyManager], body(ZTicketPriorityUpdate), async (req, res, next) => {
    try {
        const result = await ticketService.updatePriority(req.user.company_id, req.params.id as string, req.body.priority);
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

router.post("/:id/rate", [Role.customer], body(ZTicketRate), async (req, res, next) => {
    try {
        const result = await ticketService.rateTicket(req.user.id, req.params.id as string, req.body.rating);
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

export default new Route("/ticket", router.newRouter)