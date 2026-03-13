import { Router } from "express";
import {
	addComment,
	addPublicComment,
	deleteComment,
	editComment,
	getComments,
	getPublicComments,
} from "../controllers/comment.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
	createCommentSchema,
	createPublicCommentSchema,
	updateCommentSchema,
} from "../validation/comment.schemas.js";

const router = Router();

router.get("/public", getPublicComments);
router.post("/public", validateBody(createPublicCommentSchema), addPublicComment);

router.get("/", requireAuth, getComments);
router.post("/", requireAuth, validateBody(createCommentSchema), addComment);
router.put("/:id", requireAuth, validateBody(updateCommentSchema), editComment);
router.delete("/:id", requireAuth, deleteComment);

export default router;
