import express from 'express';
import {
  listPages,
  getPageById,
  getPageBySlug,
  trackHubClick,
  trackPageView,
  createPage,
  updatePage,
  deletePage,
} from '../controllers/page.controller.js';
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createPageSchema, updatePageSchema } from "../validation/page.schemas.js";

const router = express.Router();

// Frontend route - Get page by slug
router.get('/view/:slug', getPageBySlug);        // Get page by slug
router.post('/view/:slug/track', trackPageView);
router.post('/view/:slug/hub-click', trackHubClick);

// Admin routes (CRUD)
router.get('/', listPages);                      // Get all pages
router.post('/', requireAuth, validateBody(createPageSchema), createPage);                    // Create page
router.get('/:id', getPageById);                 // Get page by ID
router.put('/:id', requireAuth, validateBody(updatePageSchema), updatePage);                  // Update page
router.delete('/:id', requireAuth, deletePage);               // Delete page

export default router;
