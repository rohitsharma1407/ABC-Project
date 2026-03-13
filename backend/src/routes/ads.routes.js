import { Router } from "express";
import { editAdsSettings, getAdsSettings } from "../controllers/ads.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { updateAdsSchema } from "../validation/ads.schemas.js";

const router = Router();

router.get("/", getAdsSettings);
router.put("/", requireAuth, validateBody(updateAdsSchema), editAdsSettings);

export default router;
