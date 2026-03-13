import { Router } from "express";
import {
  addNavigationItem,
  addSubpageItem,
  deleteNavigationItem,
  deleteSubpageItem,
  editNavigationBranding,
  editNavigationItem,
  editSubpageItem,
  getNavigationBranding,
  getNavigation
} from "../controllers/navigation.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { navBrandingSchema, navItemSchema, navSubpageSchema } from "../validation/navigation.schemas.js";

const router = Router();

router.get("/", getNavigation);
router.get("/branding", getNavigationBranding);
router.put("/branding", requireAuth, validateBody(navBrandingSchema), editNavigationBranding);

router.post("/", requireAuth, validateBody(navItemSchema), addNavigationItem);
router.put("/:id", requireAuth, validateBody(navItemSchema.partial()), editNavigationItem);
router.delete("/:id", requireAuth, deleteNavigationItem);

router.post("/:id/subpages", requireAuth, validateBody(navSubpageSchema), addSubpageItem);
router.put("/:id/subpages/:subId", requireAuth, validateBody(navSubpageSchema.partial()), editSubpageItem);
router.delete("/:id/subpages/:subId", requireAuth, deleteSubpageItem);

export default router;
