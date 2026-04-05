import { Request, Response } from 'express';
import WinnerVerification from '../models/WinnerVerification';
import Draw from '../models/Draw';
import { sendVerificationStatusEmail } from '../services/mailService';

// Winner uploads proof
export const uploadProof = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { drawId, proofImageUrl } = req.body;

    if (!drawId || !proofImageUrl) {
      res.status(400).json({ message: 'drawId and proofImageUrl are required.' });
      return;
    }

    // Check that user is actually a winner in this draw
    const draw = await Draw.findById(drawId);
    if (!draw) {
      res.status(404).json({ message: 'Draw not found.' });
      return;
    }

    const isWinner = draw.winners.some((w: any) => w.userId.toString() === userId);
    if (!isWinner) {
      res.status(403).json({ message: 'You are not a winner in this draw.' });
      return;
    }

    const existing = await WinnerVerification.findOne({ drawId, userId });
    if (existing) {
      res.status(400).json({ message: 'Proof already submitted for this draw.' });
      return;
    }

    const verification = await WinnerVerification.create({
      drawId,
      userId,
      proofImageUrl,
      status: 'PENDING',
    });

    res.status(201).json(verification);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// Admin: get all verifications
export const getAllVerifications = async (req: Request, res: Response): Promise<void> => {
  try {
    const verifications = await WinnerVerification.find()
      .populate('userId', 'name email')
      .populate('drawId', 'month year')
      .sort({ createdAt: -1 });
    res.json(verifications);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// Admin: update verification status (APPROVED / REJECTED / PAID)
export const updateVerificationStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, adminNotes } = req.body;

    if (!['APPROVED', 'REJECTED', 'PAID'].includes(status)) {
      res.status(400).json({ message: 'Invalid status.' });
      return;
    }

    const verification = await WinnerVerification.findByIdAndUpdate(
      req.params.id,
      { status, adminNotes },
      { new: true }
    ).populate('userId', 'name email');

    if (!verification) {
      res.status(404).json({ message: 'Verification not found.' });
      return;
    }

    // Send email notification
    const user = verification.userId as any;
    if (user && user.email) {
        await sendVerificationStatusEmail(user.name, user.email, status, adminNotes);
    }

    res.json(verification);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// User: get my winnings
export const getMyWinnings = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const verifications = await WinnerVerification.find({ userId })
      .populate('drawId', 'month year winningNumbers')
      .sort({ createdAt: -1 });
    res.json(verifications);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};
