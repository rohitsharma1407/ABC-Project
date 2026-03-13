import {
  countFeaturedNews,
  createNews,
  findNewsById,
  findNewsBySlug,
  findNewsBySlugExcludingId,
  queryNews,
  removeNews,
  updateNews,
} from "../models/news.model.js";

function normalizeTags(rawTags) {
  if (Array.isArray(rawTags)) {
    return rawTags
      .map((tag) => String(tag).trim().toLowerCase())
      .filter(Boolean);
  }

  if (typeof rawTags === "string") {
    return rawTags
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);
  }

  return [];
}

function setPublicCache(res, seconds = 60) {
  res.set("Cache-Control", `public, max-age=${seconds}, stale-while-revalidate=300`);
}

export async function listNews(_req, res) {
  try {
    const { status, category, search, limit, featured } = _req.query;
    const parsedLimit = limit ? Number.parseInt(limit, 10) : undefined;
    const parsedFeatured =
      featured === "true" ? true : featured === "false" ? false : undefined;

    const items = await queryNews({
      status,
      category,
      search,
      limit: Number.isNaN(parsedLimit) ? undefined : parsedLimit,
      featured: parsedFeatured,
    });

    if (status === "published" && !search) {
      setPublicCache(res, 60);
    }

    return res.json({ success: true, data: items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to list posts" });
  }
}

export async function getNewsById(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: "Invalid post id" });
    }

    const item = await findNewsById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: "Post not found" });
    }

    if (item.status === "published") {
      setPublicCache(res, 120);
    }

    return res.json({ success: true, data: item });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load post" });
  }
}

export async function getNewsBySlug(req, res) {
  try {
    const slug = String(req.params.slug || "").trim().toLowerCase();

    if (!slug) {
      return res.status(400).json({ success: false, message: "Invalid slug" });
    }

    const item = await findNewsBySlug(slug);
    if (!item) {
      return res.status(404).json({ success: false, message: "Post not found" });
    }

    if (item.status === "published") {
      setPublicCache(res, 120);
    }

    return res.json({ success: true, data: item });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to load post" });
  }
}

export async function addNews(req, res) {
  try {
  const {
    title,
    slug,
    content,
    excerpt,
    category = "General",
    author = "Admin",
    tags,
    coverImage = "",
    status = "published",
    isFeatured = false,
    seoTitle,
    seoDescription,
    publishedAt,
  } = req.body;

  const normalizedStatus = ["draft", "published", "scheduled"].includes(status)
    ? status
    : "published";

  if (!title || !slug || !content) {
    return res.status(400).json({
      success: false,
      message: "title, slug, and content are required",
    });
  }

  if (await findNewsBySlug(slug)) {
    return res.status(409).json({
      success: false,
      message: "Slug already exists. Please use a unique slug.",
    });
  }

  if (normalizedStatus === "scheduled" && !publishedAt) {
    return res.status(400).json({
      success: false,
      message: "publishedAt is required when status is scheduled",
    });
  }

  if (Boolean(isFeatured)) {
    const featuredCount = await countFeaturedNews();
    if (featuredCount >= 3) {
      return res.status(400).json({
        success: false,
        message: "Maximum 3 pinned stories allowed. Unpin one story first.",
      });
    }
  }

  const parsedTags = normalizeTags(tags);

  const safeExcerpt = excerpt?.trim() || content.slice(0, 160);
  const safeSeoTitle = seoTitle?.trim() || title;
  const safeSeoDescription = seoDescription?.trim() || safeExcerpt;

  const item = await createNews({
    title: title.trim(),
    slug: slug.trim(),
    content: content.trim(),
    excerpt: safeExcerpt,
    category: category.trim() || "General",
    author: author.trim() || "Admin",
    tags: parsedTags,
    coverImage: coverImage.trim(),
    status: normalizedStatus,
    isFeatured: Boolean(isFeatured),
    seoTitle: safeSeoTitle,
    seoDescription: safeSeoDescription,
    publishedAt: publishedAt || null,
  });

  return res.status(201).json({ success: true, data: item });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to create post" });
  }
}

export async function editNews(req, res) {
  try {
  const id = Number.parseInt(req.params.id, 10);

  if (Number.isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid post id" });
  }

  const existing = await findNewsById(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: "Post not found" });
  }

  const {
    title,
    slug,
    content,
    excerpt,
    category,
    author,
    tags,
    coverImage,
    status,
    isFeatured,
    seoTitle,
    seoDescription,
    publishedAt,
  } = req.body;

  const normalizedStatus = ["draft", "published", "scheduled"].includes(status)
    ? status
    : undefined;

  const nextSlug = typeof slug === "string" ? slug.trim() : existing.slug;
  if (!nextSlug) {
    return res.status(400).json({ success: false, message: "slug is required" });
  }

  if (await findNewsBySlugExcludingId(nextSlug, id)) {
    return res.status(409).json({
      success: false,
      message: "Slug already exists. Please use a unique slug.",
    });
  }

  const nextStatus = normalizedStatus || existing.status;
  const nextPublishedAt =
    normalizedStatus !== undefined ? (publishedAt || null) : existing.publishedAt;

  if (nextStatus === "scheduled" && !nextPublishedAt) {
    return res.status(400).json({
      success: false,
      message: "publishedAt is required when status is scheduled",
    });
  }

  const nextContent = typeof content === "string" ? content.trim() : existing.content;
  if (!nextContent) {
    return res.status(400).json({
      success: false,
      message: "content is required",
    });
  }

  const nextTitle = typeof title === "string" ? title.trim() : existing.title;
  if (!nextTitle) {
    return res.status(400).json({
      success: false,
      message: "title is required",
    });
  }

  const parsedTags =
    tags === undefined ? existing.tags : normalizeTags(tags);

  const safeExcerpt =
    excerpt === undefined
      ? existing.excerpt
      : excerpt?.trim() || nextContent.slice(0, 160);
  const safeSeoTitle =
    seoTitle === undefined ? existing.seoTitle : seoTitle?.trim() || nextTitle;
  const safeSeoDescription =
    seoDescription === undefined
      ? existing.seoDescription
      : seoDescription?.trim() || safeExcerpt;

  const nextIsFeatured = isFeatured === undefined ? existing.isFeatured : Boolean(isFeatured);
  if (nextIsFeatured) {
    const featuredCount = await countFeaturedNews({ excludeId: id });
    if (featuredCount >= 3) {
      return res.status(400).json({
        success: false,
        message: "Maximum 3 pinned stories allowed. Unpin one story first.",
      });
    }
  }

  const updated = await updateNews(id, {
    title: nextTitle,
    slug: nextSlug,
    content: nextContent,
    excerpt: safeExcerpt,
    category: category === undefined ? existing.category : category.trim() || "General",
    author: author === undefined ? existing.author : author.trim() || "Admin",
    tags: parsedTags,
    coverImage: coverImage === undefined ? existing.coverImage : coverImage.trim(),
    status: nextStatus,
    isFeatured: nextIsFeatured,
    seoTitle: safeSeoTitle,
    seoDescription: safeSeoDescription,
    publishedAt: nextPublishedAt,
  });

  return res.json({ success: true, data: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to update post" });
  }
}

export async function deleteNews(req, res) {
  try {
  const id = Number.parseInt(req.params.id, 10);

  if (Number.isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid post id" });
  }

  const deleted = await removeNews(id);

  if (!deleted) {
    return res.status(404).json({ success: false, message: "Post not found" });
  }

  return res.json({ success: true, message: "Post deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete post" });
  }
}
