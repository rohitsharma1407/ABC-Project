import { createCategory, listCategories, removeCategory, updateCategory } from "../models/category.model.js";

export async function getCategories(req, res) {
  try {
    const includeInactive = String(req.query.includeInactive || "false").toLowerCase() === "true";
    const categories = await listCategories();
    const data = includeInactive ? categories : categories.filter((item) => item.isActive !== false);
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to list categories" });
  }
}

export async function addCategory(req, res) {
  try {
    const created = await createCategory(req.body);
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    const message = String(error?.message || "");
    if (message.includes("duplicate key")) {
      return res.status(409).json({ success: false, message: "Category name or slug already exists" });
    }
    return res.status(500).json({ success: false, message: error.message || "Failed to create category" });
  }
}

export async function editCategory(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid category id" });
    }

    const updated = await updateCategory(id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    return res.json({ success: true, data: updated });
  } catch (error) {
    const message = String(error?.message || "");
    if (message.includes("duplicate key")) {
      return res.status(409).json({ success: false, message: "Category name or slug already exists" });
    }
    return res.status(500).json({ success: false, message: error.message || "Failed to update category" });
  }
}

export async function deleteCategory(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid category id" });
    }

    const removed = await removeCategory(id);
    if (!removed) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    return res.json({ success: true, message: "Category deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete category" });
  }
}
