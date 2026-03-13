import { Router } from "express";
import {
  addFooterLink,
  addFooterSection,
  deleteFooterLink,
  deleteFooterSection,
  editFooterSocialLinks,
  editFooterLink,
  editFooterSection,
  getFooterSocialLinks,
  getFooterSections,
} from "../controllers/footer.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { footerLinkSchema, footerSectionSchema, socialLinksSchema } from "../validation/footer.schemas.js";

const router = Router();

router.get("/", getFooterSections);
router.get("/social-links", getFooterSocialLinks);
router.put("/social-links", requireAuth, validateBody(socialLinksSchema), editFooterSocialLinks);

router.post("/", requireAuth, validateBody(footerSectionSchema), addFooterSection);
router.put("/:id", requireAuth, validateBody(footerSectionSchema.partial()), editFooterSection);
router.delete("/:id", requireAuth, deleteFooterSection);

router.post("/:id/links", requireAuth, validateBody(footerLinkSchema), addFooterLink);
router.put("/:id/links/:linkId", requireAuth, validateBody(footerLinkSchema.partial()), editFooterLink);
router.delete("/:id/links/:linkId", requireAuth, deleteFooterLink);

export default router;
