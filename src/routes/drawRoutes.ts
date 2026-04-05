import express from 'express';
import { createDraw, simulateDraw, publishDraw, getPublishedDraws, getAllDraws } from '../controllers/drawController';
import { protect } from '../middleware/authMiddleware';
import { adminOnly } from '../middleware/adminMiddleware';

const router = express.Router();

// Public
router.get('/published', getPublishedDraws);

// Admin
router.get('/', protect, adminOnly, getAllDraws);
router.post('/', protect, adminOnly, createDraw);
router.post('/:id/simulate', protect, adminOnly, simulateDraw);
router.post('/:id/publish', protect, adminOnly, publishDraw);

export default router;
