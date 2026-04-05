import express from 'express';
import { getPlatformStats } from '../controllers/adminController';
import { protect } from '../middleware/authMiddleware';
import { adminOnly } from '../middleware/adminMiddleware';

const router = express.Router();

router.get('/stats', protect, adminOnly, getPlatformStats);

export default router;
