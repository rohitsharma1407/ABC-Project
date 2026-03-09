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

const siteSettingsSchema = new mongoose.Schema(
  {
    singleton: { type: String, required: true, unique: true, default: "default" },
    logoUrl: { type: String, trim: true, default: "/img/logo.png" },
    logoAlt: { type: String, trim: true, default: "NEXTO logo" },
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
  logoUrl: "/img/logo.png",
  logoAlt: "NEXTO logo",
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
  return mapSettings(settings);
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
  const safePlacements = Array.isArray(payload?.placements)
    ? payload.placements.map((item) => ({
        key: String(item?.key || "").trim(),
        label: String(item?.label || "").trim() || "Ad Placement",
        enabled: Boolean(item?.enabled),
        slotId: String(item?.slotId || "").trim(),
        format: String(item?.format || "auto").trim() || "auto",
        fullWidthResponsive: item?.fullWidthResponsive !== false,
      }))
    : [];

  const updated = await SiteSettingsModel.findOneAndUpdate(
    { singleton: "default" },
    {
      ads: {
        adsenseEnabled: Boolean(payload?.adsenseEnabled),
        adsenseClientId: String(payload?.adsenseClientId || "").trim(),
        autoAdsEnabled: Boolean(payload?.autoAdsEnabled),
        placements: safePlacements,
      },
    },
    { new: true, upsert: true },
  );

  return mapSettings(updated);
}

export function getDefaultAdsSettings() {
  return JSON.parse(JSON.stringify(DEFAULT_ADS_SETTINGS));
}
