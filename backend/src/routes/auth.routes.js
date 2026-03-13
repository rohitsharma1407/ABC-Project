import { Router } from "express";
import { adminLogin, adminLogout, getMe, refreshAccessToken } from "../controllers/auth.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { adminLoginSchema, logoutSchema, refreshTokenSchema } from "../validation/auth.schemas.js";
import { loginRateLimit } from "../middleware/rate-limit.middleware.js";

const router = Router();

router.post("/login", loginRateLimit, validateBody(adminLoginSchema), adminLogin);
router.post("/refresh", validateBody(refreshTokenSchema), refreshAccessToken);
router.post("/logout", validateBody(logoutSchema), adminLogout);
router.get("/me", requireAuth, getMe);

export default router;
