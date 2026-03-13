import mongoose from "mongoose";

const newsSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, index: true },
    content: { type: String, required: true },
    excerpt: { type: String, default: "" },
    category: { type: String, default: "General", trim: true },
    author: { type: String, default: "Admin", trim: true },
    tags: [{ type: String }],
    coverImage: { type: String, default: "" },
    status: { type: String, enum: ["draft", "published", "scheduled"], default: "published" },
    isFeatured: { type: Boolean, default: false },
    seoTitle: { type: String, default: "" },
    seoDescription: { type: String, default: "" },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

const NewsModel = mongoose.models.News || mongoose.model("News", newsSchema);

function mapDoc(doc) {
  if (!doc) {
    return null;
  }

  const item = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, ...rest } = item;
  return rest;
}

async function getNextNewsId() {
  const last = await NewsModel.findOne().sort({ id: -1 }).lean();
  return last?.id ? last.id + 1 : 1;
}

function getDefaultSeedNews() {
  const now = new Date();
  return [
    {
      id: 1,
      title: "Welcome to the Education Platform",
      slug: "welcome-education-platform",
      content: "This is your first demo news item.",
      excerpt: "This is your first demo news item.",
      category: "General",
      author: "Admin",
      tags: ["welcome", "demo"],
      coverImage: "",
      status: "published",
      isFeatured: false,
      seoTitle: "Welcome to the Education Platform",
      seoDescription: "This is your first demo news item.",
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export async function initNewsCollection() {
  const count = await NewsModel.countDocuments();
  if (count > 0) {
    return;
  }

  const seed = getDefaultSeedNews().map((item, index) => ({
    ...item,
    id: Number.isInteger(item.id) ? item.id : index + 1,
  }));

  await NewsModel.insertMany(seed, { ordered: true });
}

export async function getAllNews() {
  const items = await NewsModel.find().sort({ createdAt: -1 }).lean();
  return items.map(mapDoc);
}

export async function queryNews({ status, category, featured, search, limit } = {}) {
  const filter = {};

  if (status) {
    filter.status = status;
  }

  if (category) {
    filter.category = new RegExp(`^${String(category).trim()}$`, "i");
  }

  if (featured === true || featured === false) {
    filter.isFeatured = featured;
  }

  if (search) {
    const safeSearch = String(search).trim();
    if (safeSearch) {
      const regex = new RegExp(safeSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { title: regex },
        { excerpt: regex },
        { content: regex },
        { category: regex },
        { author: regex },
      ];
    }
  }

  let query = NewsModel.find(filter).sort({ createdAt: -1 });
  if (Number.isInteger(limit) && limit > 0) {
    query = query.limit(limit);
  }

  const items = await query.lean();
  return items.map(mapDoc);
}

export async function findNewsById(id) {
  const item = await NewsModel.findOne({ id }).lean();
  return mapDoc(item);
}

export async function findNewsBySlug(slug) {
  const item = await NewsModel.findOne({ slug }).lean();
  return mapDoc(item);
}

export async function findNewsBySlugExcludingId(slug, id) {
  const item = await NewsModel.findOne({ slug, id: { $ne: id } }).lean();
  return mapDoc(item);
}

export async function countFeaturedNews({ excludeId } = {}) {
  const filter = { isFeatured: true };
  if (Number.isInteger(excludeId)) {
    filter.id = { $ne: excludeId };
  }

  return NewsModel.countDocuments(filter);
}

export async function createNews(payload) {
  const now = new Date();
  const publishedAt =
    payload.status === "published" ? payload.publishedAt || now : payload.publishedAt || null;

  const item = await NewsModel.create({
    ...payload,
    id: await getNextNewsId(),
    publishedAt,
  });

  return mapDoc(item);
}

export async function updateNews(id, payload) {
  const existing = await NewsModel.findOne({ id }).lean();
  if (!existing) {
    return null;
  }

  let publishedAt = existing.publishedAt;
  if (payload.status === "published") {
    publishedAt = payload.publishedAt || existing.publishedAt || new Date();
  }
  if (payload.status === "draft") {
    publishedAt = null;
  }
  if (payload.status === "scheduled") {
    publishedAt = payload.publishedAt || existing.publishedAt || null;
  }

  const updated = await NewsModel.findOneAndUpdate(
    { id },
    { ...payload, publishedAt },
    { new: true },
  ).lean();

  return mapDoc(updated);
}

export async function removeNews(id) {
  const deleted = await NewsModel.findOneAndDelete({ id }).lean();
  return Boolean(deleted);
}
