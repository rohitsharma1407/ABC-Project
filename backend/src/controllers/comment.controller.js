import { createComment, listComments, removeComment, updateComment } from "../models/comment.model.js";

export async function getPublicComments(req, res) {
  try {
    const postSlug = String(req.query.postSlug || "").trim();
    if (!postSlug) {
      return res.status(400).json({ success: false, message: "postSlug is required" });
    }

    const data = await listComments({ status: "approved", postSlug });
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load comments" });
  }
}

export async function addPublicComment(req, res) {
  try {
    const payload = {
      postSlug: String(req.body?.postSlug || "").trim(),
      postTitle: String(req.body?.postTitle || "").trim(),
      authorName: String(req.body?.authorName || "").trim(),
      authorEmail: String(req.body?.authorEmail || "").trim(),
      content: String(req.body?.content || "").trim(),
      status: "pending",
    };

    const created = await createComment(payload);
    return res.status(201).json({
      success: true,
      message: "Comment submitted for review",
      data: { id: created.id, status: created.status },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to submit comment" });
  }
}

export async function getComments(req, res) {
  try {
    const data = await listComments({
      status: req.query.status ? String(req.query.status).trim() : undefined,
      postSlug: req.query.postSlug ? String(req.query.postSlug).trim() : undefined,
    });

    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to list comments" });
  }
}

export async function addComment(req, res) {
  try {
    const created = await createComment(req.body);
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to create comment" });
  }
}

export async function editComment(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid comment id" });
    }

    const updated = await updateComment(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: "Comment not found" });
    }

    return res.json({ success: true, data: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update comment" });
  }
}

export async function deleteComment(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid comment id" });
    }

    const removed = await removeComment(id);
    if (!removed) {
      return res.status(404).json({ success: false, message: "Comment not found" });
    }

    return res.json({ success: true, message: "Comment deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete comment" });
  }
}
