import express from 'express';
import { getAllCharities, getCharityById, selectCharity, createCharity, updateCharity, deleteCharity } from '../controllers/charityController';
import { protect } from '../middleware/authMiddleware';
import { adminOnly } from '../middleware/adminMiddleware';

const router = express.Router();

// Public
router.get('/', getAllCharities);
router.get('/:id', getCharityById);

// Authenticated user
router.post('/select', protect, selectCharity);

// Admin only
router.post('/', protect, adminOnly, createCharity);
router.put('/:id', protect, adminOnly, updateCharity);
router.delete('/:id', protect, adminOnly, deleteCharity);

export default router;
