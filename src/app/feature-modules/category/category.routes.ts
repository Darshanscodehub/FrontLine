import { factoryRouter } from "../../routes/router.js";
import { Route } from "../../routes/routes.types.js";
import { ResponseHandler } from "../../utilities/response.handler.js";
import { body } from "../../utilities/validate.js";
import { Role } from "../user/user.types.js";
import categoryService from "./category.service.js";
import { ZCategoryCreate, ZCategoryUpdate } from "./category.types.js";

const router = factoryRouter();

router.post("/create", [Role.companyAdmin, Role.companyManager], body(ZCategoryCreate), async (req, res, next) => {
    try {
        const category = await categoryService.createCategory(req.user.companyId, req.body);
        res.send(new ResponseHandler(category));
    } catch (error) {
        next(error);
    }
})

router.get("/all", [Role.companyAdmin, Role.companyManager], async (req, res, next) => {
    try {
        const categories = await categoryService.getAllCategories(req.user.companyId);
        res.send(new ResponseHandler(categories));
    } catch (error) {
        next(error);
    }
})

router.get("/:id", [Role.companyAdmin, Role.companyManager], async (req, res, next) => {
    try {
        const category = await categoryService.getOneCategory(req.user.companyId, req.params.id as string);
        res.send(new ResponseHandler(category));
    } catch (error) {
        next(error);
    }
})

router.patch("/:id", [Role.companyAdmin, Role.companyManager], body(ZCategoryUpdate), async (req, res, next) => {
    try {
        const category = await categoryService.updateCategory(req.user.companyId, req.params.id as string, req.body);
        res.send(new ResponseHandler(category));
    } catch (error) {
        next(error);
    }
})

router.delete("/:id", [Role.companyAdmin, Role.companyManager], async (req, res, next) => {
    try {
        const category = await categoryService.deleteCategory(req.user.companyId, req.params.id as string);
        res.send(new ResponseHandler(category));
    } catch (error) {
        next(error);
    }
})

export default new Route("/category", router.newRouter)