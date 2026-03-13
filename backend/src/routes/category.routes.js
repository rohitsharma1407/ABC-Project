import { Router } from "express";
import { addCategory, deleteCategory, editCategory, getCategories } from "../controllers/category.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createCategorySchema, updateCategorySchema } from "../validation/category.schemas.js";

const router = Router();

router.get("/", getCategories);
router.post("/", requireAuth, validateBody(createCategorySchema), addCategory);
router.put("/:id", requireAuth, validateBody(updateCategorySchema), editCategory);
router.delete("/:id", requireAuth, deleteCategory);

export default router;
