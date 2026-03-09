import {
  getDefaultAdsSettings,
  getSiteSettings,
  updateAdsSettings,
} from "../models/site-settings.model.js";

function sanitizeAdsPayload(input) {
  const fallback = getDefaultAdsSettings();

  const placements = Array.isArray(input?.placements)
    ? input.placements
        .map((item, index) => ({
          key: String(item?.key || "").trim(),
          label: String(item?.label || "").trim() || `Placement ${index + 1}`,
          enabled: Boolean(item?.enabled),
          slotId: String(item?.slotId || "").trim(),
          format: String(item?.format || "auto").trim() || "auto",
          fullWidthResponsive: item?.fullWidthResponsive !== false,
        }))
        .filter((item) => item.key)
    : fallback.placements;

  return {
    adsenseEnabled: Boolean(input?.adsenseEnabled),
    adsenseClientId: String(input?.adsenseClientId || "").trim(),
    autoAdsEnabled: Boolean(input?.autoAdsEnabled),
    placements,
  };
}

export async function getAdsSettings(_req, res) {
  try {
    const settings = await getSiteSettings();
    const fallback = getDefaultAdsSettings();
    return res.json({
      success: true,
      data: settings?.ads || fallback,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load ads settings",
    });
  }
}

export async function editAdsSettings(req, res) {
  try {
    const payload = sanitizeAdsPayload(req.body);

    if (payload.adsenseEnabled && !payload.adsenseClientId) {
      return res.status(400).json({
        success: false,
        message: "adsenseClientId is required when adsenseEnabled is true",
      });
    }

    const updated = await updateAdsSettings(payload);
    return res.json({ success: true, data: updated.ads });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update ads settings",
    });
  }
}
