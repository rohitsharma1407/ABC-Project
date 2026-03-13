import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    name: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, trim: true, unique: true, index: true },
    description: { type: String, default: "", trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

const CategoryModel = mongoose.models.Category || mongoose.model("Category", categorySchema);

function mapDoc(doc) {
  if (!doc) return null;
  const item = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, ...rest } = item;
  return rest;
}

function createSlug(name = "") {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function getNextId() {
  const last = await CategoryModel.findOne().sort({ id: -1 }).lean();
  return last?.id ? last.id + 1 : 1;
}

export async function initCategoryCollection() {
  const count = await CategoryModel.countDocuments();
  if (count > 0) return;

  const seed = ["General", "Application", "Admit Card", "Result"].map((name, index) => ({
    id: index + 1,
    name,
    slug: createSlug(name),
    description: "",
    isActive: true,
  }));

  await CategoryModel.insertMany(seed, { ordered: true });
}

export async function listCategories() {
  const items = await CategoryModel.find().sort({ name: 1 }).lean();
  return items.map(mapDoc);
}

export async function createCategory(payload) {
  const name = String(payload?.name || "").trim();
  const slug = String(payload?.slug || "").trim() || createSlug(name);
  const created = await CategoryModel.create({
    id: await getNextId(),
    name,
    slug,
    description: String(payload?.description || "").trim(),
    isActive: payload?.isActive !== false,
  });

  return mapDoc(created);
}

export async function updateCategory(id, payload = {}) {
  const current = await CategoryModel.findOne({ id }).lean();
  if (!current) return null;

  const nextName = payload.name === undefined ? current.name : String(payload.name || "").trim();
  const nextSlug = payload.slug === undefined
    ? current.slug
    : String(payload.slug || "").trim() || createSlug(nextName);

  const updated = await CategoryModel.findOneAndUpdate(
    { id },
    {
      name: nextName,
      slug: nextSlug,
      ...(payload.description !== undefined ? { description: String(payload.description || "").trim() } : {}),
      ...(payload.isActive !== undefined ? { isActive: Boolean(payload.isActive) } : {}),
    },
    { new: true },
  ).lean();

  return mapDoc(updated);
}

export async function removeCategory(id) {
  const removed = await CategoryModel.findOneAndDelete({ id }).lean();
  return Boolean(removed);
}
