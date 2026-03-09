import mongoose from "mongoose";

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
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

const PageModel =
  mongoose.models.Page || mongoose.model("Page", pageSchema);

export default PageModel;
