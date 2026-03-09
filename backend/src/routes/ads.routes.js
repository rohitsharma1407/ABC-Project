import { Router } from "express";
import { editAdsSettings, getAdsSettings } from "../controllers/ads.controller.js";

const router = Router();

router.get("/", getAdsSettings);
router.put("/", editAdsSettings);

export default router;
