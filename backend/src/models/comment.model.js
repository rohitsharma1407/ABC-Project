import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    postId: { type: Number, default: null, index: true },
    postSlug: { type: String, default: "", trim: true, index: true },
    postTitle: { type: String, default: "", trim: true },
    authorName: { type: String, required: true, trim: true },
    authorEmail: { type: String, default: "", trim: true },
    content: { type: String, required: true, trim: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
  },
  { timestamps: true, versionKey: false },
);

const CommentModel = mongoose.models.Comment || mongoose.model("Comment", commentSchema);

function mapDoc(doc) {
  if (!doc) return null;
  const item = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, ...rest } = item;
  return rest;
}

async function getNextId() {
  const last = await CommentModel.findOne().sort({ id: -1 }).lean();
  return last?.id ? last.id + 1 : 1;
}

export async function initCommentCollection() {
  const count = await CommentModel.countDocuments();
  if (count > 0) return;

  await CommentModel.insertMany(
    [
      {
        id: 1,
        postId: 1,
        postSlug: "welcome-education-platform",
        postTitle: "Welcome to the Education Platform",
        authorName: "Demo User",
        authorEmail: "demo@example.com",
        content: "Great platform. Looking forward to more updates!",
        status: "approved",
      },
    ],
    { ordered: true },
  );
}

export async function listComments({ status, postSlug } = {}) {
  const filter = {};
  if (status) filter.status = status;
  if (postSlug) filter.postSlug = String(postSlug).trim();

  const items = await CommentModel.find(filter).sort({ createdAt: -1 }).lean();
  return items.map(mapDoc);
}

export async function createComment(payload) {
  const created = await CommentModel.create({
    id: await getNextId(),
    postId: Number.isInteger(payload?.postId) ? payload.postId : null,
    postSlug: String(payload?.postSlug || "").trim(),
    postTitle: String(payload?.postTitle || "").trim(),
    authorName: String(payload?.authorName || "").trim(),
    authorEmail: String(payload?.authorEmail || "").trim(),
    content: String(payload?.content || "").trim(),
    status: payload?.status || "pending",
  });

  return mapDoc(created);
}

export async function updateComment(id, payload = {}) {
  const updated = await CommentModel.findOneAndUpdate(
    { id },
    {
      ...(payload.status !== undefined ? { status: payload.status } : {}),
      ...(payload.content !== undefined ? { content: String(payload.content || "").trim() } : {}),
    },
    { new: true },
  ).lean();

  return mapDoc(updated);
}

export async function removeComment(id) {
  const removed = await CommentModel.findOneAndDelete({ id }).lean();
  return Boolean(removed);
}
