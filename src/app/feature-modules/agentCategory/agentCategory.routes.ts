import { factoryRouter } from "../../routes/router.js";
import { Route } from "../../routes/routes.types.js";
import { ResponseHandler } from "../../utilities/response.handler.js";
import { body } from "../../utilities/validate.js";
import { Role } from "../user/user.types.js";
import agentCategoryService from "./agentCategory.service.js";
import { ZAssignCategory } from "./agentCategory.types.js";

const router = factoryRouter();

router.put("/:agentId", [Role.companyAdmin, Role.companyManager], body(ZAssignCategory), async (req, res, next) => {
    try {
        const result = await agentCategoryService.assignCategory(req.user.company_id, {
            agentId: req.params.agentId as string,
            categoryId: req.body.categoryId,
        });
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

router.delete("/:agentId", [Role.companyAdmin, Role.companyManager], async (req, res, next) => {
    try {
        const result = await agentCategoryService.removeCategory(req.user.company_id, req.params.agentId as string);
        res.send(new ResponseHandler(result));
    } catch (error) {
        next(error);
    }
})

export default new Route("/agent-category", router.newRouter)