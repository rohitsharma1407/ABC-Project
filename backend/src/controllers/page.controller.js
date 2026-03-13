import PageModel from "../models/page.model.js";

function setPublicCache(res, seconds = 60) {
  res.set("Cache-Control", `public, max-age=${seconds}, stale-while-revalidate=300`);
}

// Helper function to generate slug from title
function createSlug(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Get next page ID
async function getNextPageId() {
  const last = await PageModel.findOne().sort({ id: -1 }).lean();
  return last?.id ? last.id + 1 : 1;
}

// List all pages with filters
export async function listPages(req, res) {
  try {
    const { status, category, search, limit, pageType, sort } = req.query;
    const query = {};

    if (status) query.status = status;
    if (category) query.category = category;
    if (pageType) query.pageType = pageType;

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const parsedLimit = limit ? Number.parseInt(limit, 10) : 50;
    const sortMode = String(sort || "latest").toLowerCase();
    const sortQuery =
      sortMode === 'popular'
        ? { hubClickCount: -1, viewCount: -1, updatedAt: -1, createdAt: -1 }
        : { createdAt: -1 };
    
    const items = await PageModel.find(query)
      .limit(parsedLimit)
      .sort(sortQuery)
      .lean();

    if (status === 'published' && !search) {
      setPublicCache(res, 60);
    }

    return res.json({ success: true, data: items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to list pages' });
  }
}

// Get page by ID
export async function getPageById(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid page id' });
    }

    const page = await PageModel.findOne({ id }).lean();
    if (!page) {
      return res.status(404).json({ success: false, message: 'Page not found' });
    }

    return res.json({ success: true, data: page });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to load page' });
  }
}

// Get page by slug (for frontend)
export async function getPageBySlug(req, res) {
  try {
    const { slug } = req.params;

    if (!slug) {
      return res.status(400).json({ success: false, message: 'Slug is required' });
    }

    const page = await PageModel.findOne({ slug, status: 'published' }).lean();
    if (!page) {
      return res.status(404).json({ success: false, message: 'Page not found' });
    }

    setPublicCache(res, 120);

    return res.json({ success: true, data: page });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to load page' });
  }
}

export async function trackPageView(req, res) {
  try {
    const slug = String(req.params.slug || '').trim();

    if (!slug) {
      return res.status(400).json({ success: false, message: 'Slug is required' });
    }

    const page = await PageModel.findOneAndUpdate(
      { slug, status: 'published' },
      { $inc: { viewCount: 1 } },
      { new: true, lean: true, projection: { slug: 1, viewCount: 1 } },
    );

    if (!page) {
      return res.status(404).json({ success: false, message: 'Page not found' });
    }

    return res.json({ success: true, data: page });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to track page view' });
  }
}

export async function trackHubClick(req, res) {
  try {
    const slug = String(req.params.slug || '').trim();

    if (!slug) {
      return res.status(400).json({ success: false, message: 'Slug is required' });
    }

    const page = await PageModel.findOneAndUpdate(
      { slug, status: 'published' },
      { $inc: { hubClickCount: 1 } },
      { new: true, lean: true, projection: { slug: 1, hubClickCount: 1 } },
    );

    if (!page) {
      return res.status(404).json({ success: false, message: 'Page not found' });
    }

    return res.json({ success: true, data: page });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to track hub click' });
  }
}

// Create page
export async function createPage(req, res) {
  try {
    const {
      title,
      slug: customSlug,
      content,
      description = '',
      pageType = 'page',
      navLink = '',
      category = 'General',
      author = 'Admin',
      tags = [],
      coverImage = '',
      status = 'drafted',
      seoTitle = '',
      seoDescription = '',
      seoKeywords = '',
      viewCount = 0,
      hubClickCount = 0,
      landingConfig = null,
      publishedAt = null,
    } = req.body;

    // Validation
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Content is required' });
    }

    // Generate slug
    const slug = customSlug ? customSlug.toLowerCase() : createSlug(title);

    // Check if slug already exists
    const existingPage = await PageModel.findOne({ slug }).lean();
    if (existingPage) {
      return res.status(409).json({ success: false, message: 'Page with this slug already exists' });
    }

    // Get next ID
    const nextId = await getNextPageId();

    // Create page
    const newPage = new PageModel({
      id: nextId,
      title: title.trim(),
      slug,
      content,
      description: description.trim(),
      pageType,
      navLink,
      category,
      author,
      tags: Array.isArray(tags) ? tags : [],
      coverImage,
      status,
      seoTitle: seoTitle.trim(),
      seoDescription: seoDescription.trim(),
      seoKeywords: seoKeywords.trim(),
      viewCount: Number.isFinite(viewCount) ? Math.max(0, Number(viewCount)) : 0,
      hubClickCount: Number.isFinite(hubClickCount) ? Math.max(0, Number(hubClickCount)) : 0,
      landingConfig,
      publishedAt: status === 'published' ? (publishedAt || new Date()) : publishedAt,
    });

    await newPage.save();
    const savedPage = newPage.toObject();

    return res.status(201).json({ success: true, data: savedPage, message: 'Page created successfully' });
  } catch (error) {
    console.error('Error creating page:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to create page' });
  }
}

// Update page
export async function updatePage(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid page id' });
    }

    const {
      title,
      content,
      description = '',
      pageType = 'page',
      navLink = '',
      category = 'General',
      author = 'Admin',
      tags = [],
      coverImage = '',
      status = 'drafted',
      seoTitle = '',
      seoDescription = '',
      seoKeywords = '',
      viewCount,
      hubClickCount,
      landingConfig,
      publishedAt,
    } = req.body;

    const page = await PageModel.findOne({ id });
    if (!page) {
      return res.status(404).json({ success: false, message: 'Page not found' });
    }

    // Update fields
    if (title) page.title = title.trim();
    if (content) page.content = content;
    if (description !== undefined) page.description = description.trim();
    if (pageType) page.pageType = pageType;
    if (navLink !== undefined) page.navLink = navLink;
    if (category) page.category = category;
    if (author) page.author = author;
    if (Array.isArray(tags)) page.tags = tags;
    if (coverImage !== undefined) page.coverImage = coverImage;
    if (status) page.status = status;
    if (seoTitle !== undefined) page.seoTitle = seoTitle.trim();
    if (seoDescription !== undefined) page.seoDescription = seoDescription.trim();
    if (seoKeywords !== undefined) page.seoKeywords = seoKeywords.trim();
    if (viewCount !== undefined && Number.isFinite(Number(viewCount))) page.viewCount = Math.max(0, Number(viewCount));
    if (hubClickCount !== undefined && Number.isFinite(Number(hubClickCount))) page.hubClickCount = Math.max(0, Number(hubClickCount));
    if (landingConfig !== undefined) page.landingConfig = landingConfig;
    
    // Update published date if status changed to published
    if (status === 'published' && !page.publishedAt) {
      page.publishedAt = publishedAt || new Date();
    }

    await page.save();
    const updatedPage = page.toObject();

    return res.json({ success: true, data: updatedPage, message: 'Page updated successfully' });
  } catch (error) {
    console.error('Error updating page:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update page' });
  }
}

// Delete page
export async function deletePage(req, res) {
  try {
    const id = Number.parseInt(req.params.id, 10);

    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Invalid page id' });
    }

    const result = await PageModel.deleteOne({ id });

    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Page not found' });
    }

    return res.json({ success: true, message: 'Page deleted successfully' });
  } catch (error) {
    console.error('Error deleting page:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to delete page' });
  }
}
