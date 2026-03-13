import { Router } from "express";
import {
	addNews,
	deleteNews,
	editNews,
	getNewsById,
	getNewsBySlug,
	listNews,
} from "../controllers/news.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createNewsSchema, updateNewsSchema } from "../validation/news.schemas.js";

const router = Router();

router.get("/", listNews);
router.get("/slug/:slug", getNewsBySlug);
router.get("/:id", getNewsById);
router.post("/", requireAuth, validateBody(createNewsSchema), addNews);
router.put("/:id", requireAuth, validateBody(updateNewsSchema), editNews);
router.delete("/:id", requireAuth, deleteNews);

export default router;
