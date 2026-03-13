import mongoose from "mongoose";

const adminSessionSchema = new mongoose.Schema(
  {
    jti: { type: String, required: true, unique: true, index: true },
    userEmail: { type: String, required: true, trim: true, index: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AdminSessionModel =
  mongoose.models.AdminSession || mongoose.model("AdminSession", adminSessionSchema);

function mapDoc(doc) {
  if (!doc) {
    return null;
  }

  const item = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, ...rest } = item;
  return rest;
}

export async function createAdminSession({ jti, userEmail, expiresAt }) {
  const created = await AdminSessionModel.create({ jti, userEmail, expiresAt, revokedAt: null });
  return mapDoc(created);
}

export async function findAdminSessionByJti(jti) {
  const found = await AdminSessionModel.findOne({ jti }).lean();
  return mapDoc(found);
}

export async function revokeAdminSession(jti) {
  const updated = await AdminSessionModel.findOneAndUpdate(
    { jti, revokedAt: null },
    { revokedAt: new Date() },
    { new: true },
  ).lean();

  return mapDoc(updated);
}
