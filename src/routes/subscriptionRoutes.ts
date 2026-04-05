import express from 'express';
import { createSubscription, getMySubscription, cancelSubscription } from '../controllers/subscriptionController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/', protect, createSubscription);
router.get('/me', protect, getMySubscription);
router.put('/cancel', protect, cancelSubscription);

export default router;
