import { createUser, listUsers, removeUser, updateUser } from "../models/user.model.js";

export async function getUsers(req, res) {
  try {
    const data = await listUsers({
      status: req.query.status ? String(req.query.status).trim() : undefined,
      role: req.query.role ? String(req.query.role).trim() : undefined,
    });

    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to list users" });
  }
}

export async function addUser(req, res) {
  try {
    const created = await createUser(req.body);
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    const message = String(error?.message || "");
    if (message.includes("duplicate key")) {
      return res.status(409).json({ success: false, message: "Email already exists" });
    }
    return res.status(500).json({ success: false, message: error.message || "Failed to create user" });
  }
}

export async function editUser(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid user id" });
    }

    const updated = await updateUser(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.json({ success: true, data: updated });
  } catch (error) {
    const message = String(error?.message || "");
    if (message.includes("duplicate key")) {
      return res.status(409).json({ success: false, message: "Email already exists" });
    }
    return res.status(500).json({ success: false, message: error.message || "Failed to update user" });
  }
}

export async function deleteUser(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid user id" });
    }

    const removed = await removeUser(id);
    if (!removed) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.json({ success: true, message: "User deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete user" });
  }
}
