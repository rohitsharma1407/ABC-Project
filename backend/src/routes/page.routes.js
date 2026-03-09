import express from 'express';
import {
  listPages,
  getPageById,
  getPageBySlug,
  createPage,
  updatePage,
  deletePage,
} from '../controllers/page.controller.js';

const router = express.Router();

// Admin routes (CRUD)
router.get('/', listPages);                      // Get all pages
router.post('/', createPage);                    // Create page
router.get('/:id', getPageById);                 // Get page by ID
router.put('/:id', updatePage);                  // Update page
router.delete('/:id', deletePage);               // Delete page

// Frontend route - Get page by slug
router.get('/view/:slug', getPageBySlug);        // Get page by slug

export default router;
