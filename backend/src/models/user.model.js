import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, unique: true, index: true },
    role: { type: String, enum: ["viewer", "editor", "admin"], default: "viewer" },
    status: { type: String, enum: ["active", "blocked"], default: "active" },
    source: { type: String, default: "manual", trim: true },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true, versionKey: false },
);

const UserModel = mongoose.models.AudienceUser || mongoose.model("AudienceUser", userSchema);

function mapDoc(doc) {
  if (!doc) return null;
  const item = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, ...rest } = item;
  return rest;
}

async function getNextId() {
  const last = await UserModel.findOne().sort({ id: -1 }).lean();
  return last?.id ? last.id + 1 : 1;
}

export async function initUserCollection() {
  const count = await UserModel.countDocuments();
  if (count > 0) return;

  await UserModel.insertMany(
    [
      {
        id: 1,
        name: "Sample Reader",
        email: "reader@nexto.com",
        role: "viewer",
        status: "active",
        source: "seed",
        lastActiveAt: new Date(),
      },
    ],
    { ordered: true },
  );
}

export async function listUsers({ status, role } = {}) {
  const filter = {};
  if (status) filter.status = status;
  if (role) filter.role = role;

  const items = await UserModel.find(filter).sort({ createdAt: -1 }).lean();
  return items.map(mapDoc);
}

export async function createUser(payload) {
  const created = await UserModel.create({
    id: await getNextId(),
    name: String(payload?.name || "").trim(),
    email: String(payload?.email || "").trim().toLowerCase(),
    role: payload?.role || "viewer",
    status: payload?.status || "active",
    source: String(payload?.source || "manual").trim() || "manual",
    lastActiveAt: payload?.lastActiveAt || new Date(),
  });

  return mapDoc(created);
}

export async function updateUser(id, payload = {}) {
  const updated = await UserModel.findOneAndUpdate(
    { id },
    {
      ...(payload.name !== undefined ? { name: String(payload.name || "").trim() } : {}),
      ...(payload.email !== undefined ? { email: String(payload.email || "").trim().toLowerCase() } : {}),
      ...(payload.role !== undefined ? { role: payload.role } : {}),
      ...(payload.status !== undefined ? { status: payload.status } : {}),
      ...(payload.source !== undefined ? { source: String(payload.source || "").trim() } : {}),
      ...(payload.lastActiveAt !== undefined ? { lastActiveAt: payload.lastActiveAt } : {}),
    },
    { new: true },
  ).lean();

  return mapDoc(updated);
}

export async function removeUser(id) {
  const removed = await UserModel.findOneAndDelete({ id }).lean();
  return Boolean(removed);
}
