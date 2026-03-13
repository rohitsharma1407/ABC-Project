import { Router } from "express";
import { editSiteSettings, getPublicSiteSettings } from "../controllers/site-settings.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { updateSiteSettingsSchema } from "../validation/site-settings.schemas.js";

const router = Router();

router.get("/", getPublicSiteSettings);
router.put("/", requireAuth, validateBody(updateSiteSettingsSchema), editSiteSettings);

export default router;
