import { Request, Response } from 'express';
import User from '../models/User';

export const addScore = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { value, date } = req.body;

    if (!value || !date) {
      res.status(400).json({ message: 'Score value and date are required.' });
      return;
    }

    if (value < 1 || value > 45) {
      res.status(400).json({ message: 'Score must be between 1 and 45 (Stableford).' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    // Add new score
    user.scores.push({ value, date: new Date(date), enteredAt: new Date() });

    // Keep only latest 5 (sorted by date desc, keep newest 5)
    if (user.scores.length > 5) {
      // Sort by enteredAt ascending and remove oldest
      user.scores.sort((a: any, b: any) => new Date(a.enteredAt).getTime() - new Date(b.enteredAt).getTime());
      user.scores = user.scores.slice(-5) as any;
    }

    await user.save();

    // Return scores sorted by date descending (most recent first)
    const sortedScores = [...user.scores].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

    res.status(201).json({ scores: sortedScores });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const getScores = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const user = await User.findById(userId).select('scores');

    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    const sortedScores = [...user.scores].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

    res.json({ scores: sortedScores });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const updateScore = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { scoreId } = req.params;
    const { value, date } = req.body;

    if (value < 1 || value > 45) {
      res.status(400).json({ message: 'Score must be between 1 and 45.' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    const score = (user.scores as any).id(scoreId);
    if (!score) {
      res.status(404).json({ message: 'Score not found.' });
      return;
    }

    if (value) score.value = value;
    if (date) score.date = new Date(date);

    await user.save();

    res.json({ scores: user.scores });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};
