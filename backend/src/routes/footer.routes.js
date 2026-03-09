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

const router = Router();

router.get("/", getFooterSections);
router.get("/social-links", getFooterSocialLinks);
router.put("/social-links", editFooterSocialLinks);

router.post("/", addFooterSection);
router.put("/:id", editFooterSection);
router.delete("/:id", deleteFooterSection);

router.post("/:id/links", addFooterLink);
router.put("/:id/links/:linkId", editFooterLink);
router.delete("/:id/links/:linkId", deleteFooterLink);

export default router;
