import { Router } from "express";
import { addUser, deleteUser, editUser, getUsers } from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createUserSchema, updateUserSchema } from "../validation/user.schemas.js";

const router = Router();

router.get("/", requireAuth, getUsers);
router.post("/", requireAuth, validateBody(createUserSchema), addUser);
router.put("/:id", requireAuth, validateBody(updateUserSchema), editUser);
router.delete("/:id", requireAuth, deleteUser);

export default router;
