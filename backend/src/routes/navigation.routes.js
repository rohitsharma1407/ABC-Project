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

const router = Router();

router.get("/", getNavigation);
router.get("/branding", getNavigationBranding);
router.put("/branding", editNavigationBranding);

router.post("/", addNavigationItem);
router.put("/:id", editNavigationItem);
router.delete("/:id", deleteNavigationItem);

router.post("/:id/subpages", addSubpageItem);
router.put("/:id/subpages/:subId", editSubpageItem);
router.delete("/:id/subpages/:subId", deleteSubpageItem);

export default router;
