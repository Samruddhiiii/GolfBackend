import express from 'express';
import { uploadProof, getAllVerifications, updateVerificationStatus, getMyWinnings } from '../controllers/winnerController';
import { protect } from '../middleware/authMiddleware';
import { adminOnly } from '../middleware/adminMiddleware';

const router = express.Router();

// User
router.post('/proof', protect, uploadProof);
router.get('/me', protect, getMyWinnings);

// Admin
router.get('/', protect, adminOnly, getAllVerifications);
router.put('/:id', protect, adminOnly, updateVerificationStatus);

export default router;
