import {
  createNavigationItem,
  createSubpage,
  findNavigationById,
  listNavigation,
  removeNavigationItem,
  removeSubpage,
  updateNavigationItem,
  updateSubpage
} from "../models/navigation.model.js";
import { getSiteSettings, updateLogoSettings } from "../models/site-settings.model.js";

function normalizePath(path) {
  const raw = String(path || "").trim();
  if (!raw) {
    return "";
  }

  return raw.startsWith("/") ? raw : `/${raw}`;
}

async function hasDuplicateTopLevelPath(path, excludeId) {
  const normalized = normalizePath(path).toLowerCase();
  if (!normalized) {
    return false;
  }

  const items = await listNavigation();
  return items.some((item) => item.id !== excludeId && String(item.path).toLowerCase() === normalized);
}

async function hasDuplicateSubPath(parentId, path, excludeSubId) {
  const parent = await findNavigationById(parentId);
  if (!parent) {
    return false;
  }

  const normalized = normalizePath(path).toLowerCase();
  return parent.subpages.some(
    (item) => item.id !== excludeSubId && String(item.path).toLowerCase() === normalized
  );
}

export async function getNavigation(_req, res) {
  try {
    const items = await listNavigation();
    const settings = await getSiteSettings();

    return res.json({
      success: true,
      data: items,
      branding: {
        logoUrl: settings?.logoUrl || "/img/logo.png",
        logoAlt: settings?.logoAlt || "NEXTO logo"
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load navigation" });
  }
}

export async function getNavigationBranding(_req, res) {
  try {
    const settings = await getSiteSettings();
    return res.json({
      success: true,
      data: {
        logoUrl: settings?.logoUrl || "/img/logo.png",
        logoAlt: settings?.logoAlt || "NEXTO logo"
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load logo settings" });
  }
}

export async function editNavigationBranding(req, res) {
  try {
    const { logoUrl, logoAlt } = req.body;

    const safeLogoUrl = String(logoUrl || "").trim();
    const safeLogoAlt = String(logoAlt || "").trim();

    if (!safeLogoUrl) {
      return res.status(400).json({ success: false, message: "logoUrl is required" });
    }

    const updated = await updateLogoSettings({
      logoUrl: safeLogoUrl,
      logoAlt: safeLogoAlt || "NEXTO logo"
    });

    return res.json({
      success: true,
      data: {
        logoUrl: updated.logoUrl,
        logoAlt: updated.logoAlt
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update logo settings" });
  }
}

export async function addNavigationItem(req, res) {
  try {
  const { label, path, icon } = req.body;

  if (!String(label || "").trim()) {
    return res.status(400).json({ success: false, message: "label is required" });
  }

  const safePath = normalizePath(path);
  if (!safePath) {
    return res.status(400).json({ success: false, message: "path is required" });
  }

  if (await hasDuplicateTopLevelPath(safePath)) {
    return res.status(409).json({ success: false, message: "Top navigation path already exists" });
  }

  const item = await createNavigationItem({
    label: String(label).trim(),
    path: safePath,
    icon: String(icon || "").trim()
  });

  return res.status(201).json({ success: true, data: item });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to create navigation item" });
  }
}

export async function editNavigationItem(req, res) {
  try {
  const navId = Number.parseInt(req.params.id, 10);
  if (Number.isNaN(navId)) {
    return res.status(400).json({ success: false, message: "Invalid navigation id" });
  }

  const item = await findNavigationById(navId);
  if (!item) {
    return res.status(404).json({ success: false, message: "Navigation item not found" });
  }

  const { label, path, icon } = req.body;
  const nextPath = path !== undefined ? normalizePath(path) : item.path;

  if (!String(label ?? item.label).trim()) {
    return res.status(400).json({ success: false, message: "label is required" });
  }

  if (!nextPath) {
    return res.status(400).json({ success: false, message: "path is required" });
  }

  if (await hasDuplicateTopLevelPath(nextPath, navId)) {
    return res.status(409).json({ success: false, message: "Top navigation path already exists" });
  }

  const updated = await updateNavigationItem(navId, {
    label: label === undefined ? undefined : String(label).trim(),
    path: nextPath,
    icon: icon === undefined ? undefined : String(icon).trim()
  });

  return res.json({ success: true, data: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update navigation item" });
  }
}

export async function deleteNavigationItem(req, res) {
  try {
  const navId = Number.parseInt(req.params.id, 10);
  if (Number.isNaN(navId)) {
    return res.status(400).json({ success: false, message: "Invalid navigation id" });
  }

  const removed = await removeNavigationItem(navId);
  if (!removed) {
    return res.status(404).json({ success: false, message: "Navigation item not found" });
  }

  return res.json({ success: true, message: "Navigation item deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete navigation item" });
  }
}

export async function addSubpageItem(req, res) {
  try {
  const navId = Number.parseInt(req.params.id, 10);
  if (Number.isNaN(navId)) {
    return res.status(400).json({ success: false, message: "Invalid navigation id" });
  }

  const { label, path } = req.body;
  const safePath = normalizePath(path);

  if (!String(label || "").trim()) {
    return res.status(400).json({ success: false, message: "subpage label is required" });
  }

  if (!safePath) {
    return res.status(400).json({ success: false, message: "subpage path is required" });
  }

  if (await hasDuplicateSubPath(navId, safePath)) {
    return res.status(409).json({ success: false, message: "Subpage path already exists in this menu" });
  }

  const created = await createSubpage(navId, {
    label: String(label).trim(),
    path: safePath
  });

  if (!created) {
    return res.status(404).json({ success: false, message: "Navigation item not found" });
  }

  return res.status(201).json({ success: true, data: created });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to create subpage" });
  }
}

export async function editSubpageItem(req, res) {
  try {
  const navId = Number.parseInt(req.params.id, 10);
  const subId = Number.parseInt(req.params.subId, 10);

  if (Number.isNaN(navId) || Number.isNaN(subId)) {
    return res.status(400).json({ success: false, message: "Invalid navigation or subpage id" });
  }

  const parent = await findNavigationById(navId);
  if (!parent) {
    return res.status(404).json({ success: false, message: "Navigation item not found" });
  }

  const existing = parent.subpages.find((entry) => entry.id === subId);
  if (!existing) {
    return res.status(404).json({ success: false, message: "Subpage not found" });
  }

  const { label, path } = req.body;
  const nextLabel = label === undefined ? existing.label : String(label).trim();
  const nextPath = path === undefined ? existing.path : normalizePath(path);

  if (!nextLabel) {
    return res.status(400).json({ success: false, message: "subpage label is required" });
  }

  if (!nextPath) {
    return res.status(400).json({ success: false, message: "subpage path is required" });
  }

  if (await hasDuplicateSubPath(navId, nextPath, subId)) {
    return res.status(409).json({ success: false, message: "Subpage path already exists in this menu" });
  }

  const updated = await updateSubpage(navId, subId, {
    label: nextLabel,
    path: nextPath
  });

  return res.json({ success: true, data: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update subpage" });
  }
}

export async function deleteSubpageItem(req, res) {
  try {
  const navId = Number.parseInt(req.params.id, 10);
  const subId = Number.parseInt(req.params.subId, 10);

  if (Number.isNaN(navId) || Number.isNaN(subId)) {
    return res.status(400).json({ success: false, message: "Invalid navigation or subpage id" });
  }

  const removed = await removeSubpage(navId, subId);
  if (!removed) {
    return res.status(404).json({ success: false, message: "Subpage not found" });
  }

  return res.json({ success: true, message: "Subpage deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete subpage" });
  }
}
