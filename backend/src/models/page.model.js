import mongoose from "mongoose";

const landingFaqSchema = new mongoose.Schema(
  {
    question: { type: String, default: "", trim: true },
    answer: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const landingConfigSchema = new mongoose.Schema(
  {
    examKey: { type: String, default: "", trim: true },
    examName: { type: String, default: "", trim: true },
    stateKey: { type: String, default: "", trim: true },
    stateName: { type: String, default: "", trim: true },
    categoryKey: { type: String, default: "", trim: true },
    categoryName: { type: String, default: "", trim: true },
    year: { type: Number, default: null },
    statusType: { type: String, default: "", trim: true },
    statusLabel: { type: String, default: "", trim: true },
    statusNote: { type: String, default: "", trim: true },
    primaryDate: { type: Date, default: null },
    ctaLabel: { type: String, default: "", trim: true },
    faqItems: { type: [landingFaqSchema], default: [] },
  },
  { _id: false },
);

const pageSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, index: true },
    content: { type: String, required: true },
    description: { type: String, default: "" },
    pageType: { type: String, enum: ["page", "custom"], default: "page", trim: true },
    navLink: { type: String, default: "", trim: true }, // Link to navigation or footer item
    category: { type: String, default: "General", trim: true },
    author: { type: String, default: "Admin", trim: true },
    tags: [{ type: String }],
    coverImage: { type: String, default: "" },
    status: { type: String, enum: ["draft", "published", "archived"], default: "published" },
    seoTitle: { type: String, default: "" },
    seoDescription: { type: String, default: "" },
    seoKeywords: { type: String, default: "" },
    viewCount: { type: Number, default: 0, min: 0 },
    hubClickCount: { type: Number, default: 0, min: 0 },
    landingConfig: { type: landingConfigSchema, default: null },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

const PageModel =
  mongoose.models.Page || mongoose.model("Page", pageSchema);

export default PageModel;
