import { Router } from "express";
import {
	addNews,
	deleteNews,
	editNews,
	getNewsById,
	getNewsBySlug,
	listNews,
} from "../controllers/news.controller.js";

const router = Router();

router.get("/", listNews);
router.get("/slug/:slug", getNewsBySlug);
router.get("/:id", getNewsById);
router.post("/", addNews);
router.put("/:id", editNews);
router.delete("/:id", deleteNews);

export default router;
