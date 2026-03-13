import mongoose from "mongoose";

const socialLinkSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const adPlacementSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: false },
    slotId: { type: String, trim: true, default: "" },
    format: { type: String, trim: true, default: "auto" },
    fullWidthResponsive: { type: Boolean, default: true },
  },
  { _id: false },
);

const adsSettingsSchema = new mongoose.Schema(
  {
    adsenseEnabled: { type: Boolean, default: false },
    adsenseClientId: { type: String, trim: true, default: "" },
    autoAdsEnabled: { type: Boolean, default: false },
    placements: { type: [adPlacementSchema], default: [] },
  },
  { _id: false },
);

const seoSettingsSchema = new mongoose.Schema(
  {
    defaultTitle: { type: String, trim: true, default: "NEXTO - Exam Preparation & Education News" },
    defaultDescription: {
      type: String,
      trim: true,
      default:
        "NEXTO - Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams.",
    },
  },
  { _id: false },
);

const siteSettingsSchema = new mongoose.Schema(
  {
    singleton: { type: String, required: true, unique: true, default: "default" },
    siteName: { type: String, trim: true, default: "NEXTO" },
    logoUrl: { type: String, trim: true, default: "/img/logo.png" },
    logoAlt: { type: String, trim: true, default: "NEXTO logo" },
    footerTagline: {
      type: String,
      trim: true,
      default:
        "Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams with expert guidance and comprehensive resources.",
    },
    newsletterEnabled: { type: Boolean, default: true },
    newsletterTitle: { type: String, trim: true, default: "Stay Updated" },
    newsletterPlaceholder: { type: String, trim: true, default: "Enter your email" },
    newsletterButtonText: { type: String, trim: true, default: "Subscribe" },
    seo: { type: seoSettingsSchema, default: () => ({}) },
    socialLinks: { type: [socialLinkSchema], default: [] },
    ads: { type: adsSettingsSchema, default: () => ({}) },
  },
  { timestamps: true, versionKey: false },
);

const SiteSettingsModel =
  mongoose.models.SiteSettings || mongoose.model("SiteSettings", siteSettingsSchema);

const DEFAULT_SOCIAL_LINKS = [
  { id: 1, name: "Facebook", url: "https://facebook.com" },
  { id: 2, name: "Twitter", url: "https://twitter.com" },
  { id: 3, name: "Instagram", url: "https://instagram.com" },
  { id: 4, name: "YouTube", url: "https://youtube.com" },
  { id: 5, name: "LinkedIn", url: "https://linkedin.com" },
  { id: 6, name: "Telegram", url: "https://telegram.org" },
];

const DEFAULT_SETTINGS = {
  singleton: "default",
  siteName: "NEXTO",
  logoUrl: "/img/logo.png",
  logoAlt: "NEXTO logo",
  footerTagline:
    "Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams with expert guidance and comprehensive resources.",
  newsletterEnabled: true,
  newsletterTitle: "Stay Updated",
  newsletterPlaceholder: "Enter your email",
  newsletterButtonText: "Subscribe",
  seo: {
    defaultTitle: "NEXTO - Exam Preparation & Education News",
    defaultDescription:
      "NEXTO - Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams.",
  },
  socialLinks: DEFAULT_SOCIAL_LINKS,
  ads: {
    adsenseEnabled: false,
    adsenseClientId: "",
    autoAdsEnabled: false,
    placements: [
      {
        key: "home_top_banner",
        label: "Home Top Banner",
        enabled: false,
        slotId: "",
        format: "horizontal",
        fullWidthResponsive: true,
      },
      {
        key: "home_between_sections",
        label: "Home Between Sections",
        enabled: false,
        slotId: "",
        format: "auto",
        fullWidthResponsive: true,
      },
      {
        key: "post_after_title",
        label: "Post After Title",
        enabled: false,
        slotId: "",
        format: "rectangle",
        fullWidthResponsive: true,
      },
      {
        key: "post_sidebar",
        label: "Post Sidebar",
        enabled: false,
        slotId: "",
        format: "vertical",
        fullWidthResponsive: false,
      },
      {
        key: "page_after_title",
        label: "Page After Title",
        enabled: false,
        slotId: "",
        format: "rectangle",
        fullWidthResponsive: true,
      },
      {
        key: "global_footer_top",
        label: "Global Footer Top",
        enabled: false,
        slotId: "",
        format: "horizontal",
        fullWidthResponsive: true,
      },
    ],
  },
};

const DEFAULT_ADS_SETTINGS = DEFAULT_SETTINGS.ads;

function normalizeAdPlacements(rawPlacements = []) {
  const safeDefaults = Array.isArray(DEFAULT_ADS_SETTINGS.placements)
    ? DEFAULT_ADS_SETTINGS.placements
    : [];
  const safeRaw = Array.isArray(rawPlacements) ? rawPlacements : [];

  const byKey = new Map(
    safeRaw
      .map((item) => ({
        ...item,
        key: String(item?.key || "").trim(),
      }))
      .filter((item) => item.key)
      .map((item) => [item.key, item]),
  );

  const normalizedDefaults = safeDefaults.map((fallbackItem) => {
    const raw = byKey.get(fallbackItem.key) || {};
    return {
      ...fallbackItem,
      ...raw,
      key: String(fallbackItem.key || "").trim(),
      label: String(raw?.label || fallbackItem.label || "Ad Placement").trim(),
      enabled: Boolean(raw?.enabled),
      slotId: String(raw?.slotId || "").trim(),
      format: String(raw?.format || fallbackItem.format || "auto").trim() || "auto",
      fullWidthResponsive: raw?.fullWidthResponsive !== false,
    };
  });

  const extraPlacements = safeRaw
    .filter((item) => {
      const key = String(item?.key || "").trim();
      return key && !safeDefaults.some((fallbackItem) => fallbackItem.key === key);
    })
    .map((item) => ({
      key: String(item?.key || "").trim(),
      label: String(item?.label || "Ad Placement").trim() || "Ad Placement",
      enabled: Boolean(item?.enabled),
      slotId: String(item?.slotId || "").trim(),
      format: String(item?.format || "auto").trim() || "auto",
      fullWidthResponsive: item?.fullWidthResponsive !== false,
    }));

  return [...normalizedDefaults, ...extraPlacements];
}

function normalizeAdsSettings(rawAds = {}) {
  return {
    adsenseEnabled: Boolean(rawAds?.adsenseEnabled),
    adsenseClientId: String(rawAds?.adsenseClientId || "").trim(),
    autoAdsEnabled: Boolean(rawAds?.autoAdsEnabled),
    placements: normalizeAdPlacements(rawAds?.placements),
  };
}

function mapSettings(doc) {
  if (!doc) {
    return null;
  }

  const item = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, ...rest } = item;
  return rest;
}

async function getOrCreateSettingsDoc() {
  let doc = await SiteSettingsModel.findOne({ singleton: "default" });
  if (!doc) {
    doc = await SiteSettingsModel.create(DEFAULT_SETTINGS);
  }

  return doc;
}

export async function initSiteSettingsCollection() {
  await getOrCreateSettingsDoc();
}

export async function getSiteSettings() {
  const settings = await getOrCreateSettingsDoc();
  const mapped = mapSettings(settings);

  return {
    ...mapped,
    ads: normalizeAdsSettings(mapped?.ads || {}),
  };
}

export async function updateLogoSettings(payload) {
  const updated = await SiteSettingsModel.findOneAndUpdate(
    { singleton: "default" },
    {
      ...(payload.logoUrl !== undefined ? { logoUrl: payload.logoUrl } : {}),
      ...(payload.logoAlt !== undefined ? { logoAlt: payload.logoAlt } : {}),
    },
    { new: true, upsert: true },
  );

  return mapSettings(updated);
}

export async function updateSocialLinks(payload) {
  const updated = await SiteSettingsModel.findOneAndUpdate(
    { singleton: "default" },
    { socialLinks: payload.socialLinks },
    { new: true, upsert: true },
  );

  return mapSettings(updated);
}

export async function updateAdsSettings(payload) {
  const normalizedAds = normalizeAdsSettings(payload || {});

  const updated = await SiteSettingsModel.findOneAndUpdate(
    { singleton: "default" },
    {
      ads: normalizedAds,
    },
    { new: true, upsert: true },
  );

  const mapped = mapSettings(updated);
  return {
    ...mapped,
    ads: normalizeAdsSettings(mapped?.ads || {}),
  };
}

export async function updateSiteSettings(payload = {}) {
  const safeUpdates = {};

  if (payload.siteName !== undefined) {
    safeUpdates.siteName = String(payload.siteName || "").trim() || "NEXTO";
  }

  if (payload.footerTagline !== undefined) {
    safeUpdates.footerTagline = String(payload.footerTagline || "").trim();
  }

  if (payload.newsletterEnabled !== undefined) {
    safeUpdates.newsletterEnabled = Boolean(payload.newsletterEnabled);
  }

  if (payload.newsletterTitle !== undefined) {
    safeUpdates.newsletterTitle = String(payload.newsletterTitle || "").trim() || "Stay Updated";
  }

  if (payload.newsletterPlaceholder !== undefined) {
    safeUpdates.newsletterPlaceholder =
      String(payload.newsletterPlaceholder || "").trim() || "Enter your email";
  }

  if (payload.newsletterButtonText !== undefined) {
    safeUpdates.newsletterButtonText = String(payload.newsletterButtonText || "").trim() || "Subscribe";
  }

  if (payload.seo && typeof payload.seo === "object") {
    const safeSeo = {};

    if (payload.seo.defaultTitle !== undefined) {
      safeSeo.defaultTitle =
        String(payload.seo.defaultTitle || "").trim() || "NEXTO - Exam Preparation & Education News";
    }

    if (payload.seo.defaultDescription !== undefined) {
      safeSeo.defaultDescription =
        String(payload.seo.defaultDescription || "").trim() ||
        "NEXTO - Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams.";
    }

    if (Object.keys(safeSeo).length > 0) {
      safeUpdates.seo = safeSeo;
    }
  }

  const updated = await SiteSettingsModel.findOneAndUpdate(
    { singleton: "default" },
    { $set: safeUpdates },
    { new: true, upsert: true },
  );

  return mapSettings(updated);
}

export function getDefaultAdsSettings() {
  return normalizeAdsSettings(DEFAULT_ADS_SETTINGS);
}
