import express from 'express';
import { addScore, getScores, updateScore } from '../controllers/scoreController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/', protect, addScore);
router.get('/', protect, getScores);
router.put('/:scoreId', protect, updateScore);

export default router;
