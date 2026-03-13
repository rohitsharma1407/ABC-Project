import { getSiteSettings, updateSiteSettings } from "../models/site-settings.model.js";

function mapPublicSettings(settings) {
  return {
    siteName: settings?.siteName || "NEXTO",
    logoUrl: settings?.logoUrl || "/img/logo.png",
    logoAlt: settings?.logoAlt || "NEXTO logo",
    footerTagline:
      settings?.footerTagline ||
      "Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams with expert guidance and comprehensive resources.",
    newsletterEnabled: settings?.newsletterEnabled !== false,
    newsletterTitle: settings?.newsletterTitle || "Stay Updated",
    newsletterPlaceholder: settings?.newsletterPlaceholder || "Enter your email",
    newsletterButtonText: settings?.newsletterButtonText || "Subscribe",
    seo: {
      defaultTitle: settings?.seo?.defaultTitle || "NEXTO - Exam Preparation & Education News",
      defaultDescription:
        settings?.seo?.defaultDescription ||
        "NEXTO - Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams.",
    },
  };
}

export async function getPublicSiteSettings(_req, res) {
  try {
    const settings = await getSiteSettings();
    return res.json({ success: true, data: mapPublicSettings(settings) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load settings" });
  }
}

export async function editSiteSettings(req, res) {
  try {
    const updated = await updateSiteSettings(req.body || {});
    return res.json({ success: true, data: mapPublicSettings(updated) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update settings" });
  }
}
