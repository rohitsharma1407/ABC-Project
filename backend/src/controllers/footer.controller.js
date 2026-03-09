import {
  createFooterLink,
  createFooterSection,
  findFooterSectionById,
  listFooterSections,
  removeFooterLink,
  removeFooterSection,
  updateFooterLink,
  updateFooterSection,
} from "../models/footer.model.js";
import { getSiteSettings, updateSocialLinks } from "../models/site-settings.model.js";

function normalizePath(path) {
  const raw = String(path || "").trim();
  if (!raw) {
    return "";
  }

  return raw.startsWith("/") ? raw : `/${raw}`;
}

async function hasDuplicateSectionTitle(title, excludeId) {
  const normalized = String(title || "").trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  const sections = await listFooterSections();
  return sections.some(
    (item) => item.id !== excludeId && String(item.title || "").trim().toLowerCase() === normalized,
  );
}

async function hasDuplicateLinkPath(sectionId, path, excludeLinkId) {
  const section = await findFooterSectionById(sectionId);
  if (!section) {
    return false;
  }

  const normalized = normalizePath(path).toLowerCase();
  return section.links.some(
    (item) => item.id !== excludeLinkId && String(item.path || "").trim().toLowerCase() === normalized,
  );
}

export async function getFooterSections(_req, res) {
  try {
    const sections = await listFooterSections();
    const settings = await getSiteSettings();
    return res.json({ success: true, data: sections, socialLinks: settings?.socialLinks || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load footer" });
  }
}

export async function getFooterSocialLinks(_req, res) {
  try {
    const settings = await getSiteSettings();
    return res.json({ success: true, data: settings?.socialLinks || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load social links" });
  }
}

export async function editFooterSocialLinks(req, res) {
  try {
    const socialLinks = Array.isArray(req.body?.socialLinks) ? req.body.socialLinks : [];

    const normalized = socialLinks
      .map((item, index) => ({
        id: index + 1,
        name: String(item?.name || "").trim(),
        url: String(item?.url || "").trim(),
      }))
      .filter((item) => item.name && item.url);

    const updated = await updateSocialLinks({ socialLinks: normalized });
    return res.json({ success: true, data: updated.socialLinks || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update social links" });
  }
}

export async function addFooterSection(req, res) {
  try {
    const { title } = req.body;
    const safeTitle = String(title || "").trim();

    if (!safeTitle) {
      return res.status(400).json({ success: false, message: "title is required" });
    }

    if (await hasDuplicateSectionTitle(safeTitle)) {
      return res.status(409).json({ success: false, message: "Footer section title already exists" });
    }

    const created = await createFooterSection({ title: safeTitle });
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to create footer section" });
  }
}

export async function editFooterSection(req, res) {
  try {
    const sectionId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(sectionId)) {
      return res.status(400).json({ success: false, message: "Invalid footer section id" });
    }

    const current = await findFooterSectionById(sectionId);
    if (!current) {
      return res.status(404).json({ success: false, message: "Footer section not found" });
    }

    const { title } = req.body;
    const safeTitle = title === undefined ? current.title : String(title).trim();

    if (!safeTitle) {
      return res.status(400).json({ success: false, message: "title is required" });
    }

    if (await hasDuplicateSectionTitle(safeTitle, sectionId)) {
      return res.status(409).json({ success: false, message: "Footer section title already exists" });
    }

    const updated = await updateFooterSection(sectionId, { title: safeTitle });
    return res.json({ success: true, data: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update footer section" });
  }
}

export async function deleteFooterSection(req, res) {
  try {
    const sectionId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(sectionId)) {
      return res.status(400).json({ success: false, message: "Invalid footer section id" });
    }

    const removed = await removeFooterSection(sectionId);
    if (!removed) {
      return res.status(404).json({ success: false, message: "Footer section not found" });
    }

    return res.json({ success: true, message: "Footer section deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete footer section" });
  }
}

export async function addFooterLink(req, res) {
  try {
    const sectionId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(sectionId)) {
      return res.status(400).json({ success: false, message: "Invalid footer section id" });
    }

    const { label, path } = req.body;
    const safeLabel = String(label || "").trim();
    const safePath = normalizePath(path);

    if (!safeLabel) {
      return res.status(400).json({ success: false, message: "link label is required" });
    }

    if (!safePath) {
      return res.status(400).json({ success: false, message: "link path is required" });
    }

    if (await hasDuplicateLinkPath(sectionId, safePath)) {
      return res.status(409).json({ success: false, message: "Footer link path already exists in this section" });
    }

    const created = await createFooterLink(sectionId, { label: safeLabel, path: safePath });
    if (!created) {
      return res.status(404).json({ success: false, message: "Footer section not found" });
    }

    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to create footer link" });
  }
}

export async function editFooterLink(req, res) {
  try {
    const sectionId = Number.parseInt(req.params.id, 10);
    const linkId = Number.parseInt(req.params.linkId, 10);

    if (Number.isNaN(sectionId) || Number.isNaN(linkId)) {
      return res.status(400).json({ success: false, message: "Invalid footer section or link id" });
    }

    const section = await findFooterSectionById(sectionId);
    if (!section) {
      return res.status(404).json({ success: false, message: "Footer section not found" });
    }

    const currentLink = section.links.find((item) => item.id === linkId);
    if (!currentLink) {
      return res.status(404).json({ success: false, message: "Footer link not found" });
    }

    const { label, path } = req.body;
    const safeLabel = label === undefined ? currentLink.label : String(label).trim();
    const safePath = path === undefined ? currentLink.path : normalizePath(path);

    if (!safeLabel) {
      return res.status(400).json({ success: false, message: "link label is required" });
    }

    if (!safePath) {
      return res.status(400).json({ success: false, message: "link path is required" });
    }

    if (await hasDuplicateLinkPath(sectionId, safePath, linkId)) {
      return res.status(409).json({ success: false, message: "Footer link path already exists in this section" });
    }

    const updated = await updateFooterLink(sectionId, linkId, { label: safeLabel, path: safePath });
    return res.json({ success: true, data: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update footer link" });
  }
}

export async function deleteFooterLink(req, res) {
  try {
    const sectionId = Number.parseInt(req.params.id, 10);
    const linkId = Number.parseInt(req.params.linkId, 10);

    if (Number.isNaN(sectionId) || Number.isNaN(linkId)) {
      return res.status(400).json({ success: false, message: "Invalid footer section or link id" });
    }

    const removed = await removeFooterLink(sectionId, linkId);
    if (!removed) {
      return res.status(404).json({ success: false, message: "Footer link not found" });
    }

    return res.json({ success: true, message: "Footer link deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete footer link" });
  }
}
