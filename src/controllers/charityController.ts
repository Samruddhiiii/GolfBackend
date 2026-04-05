import { Request, Response } from 'express';
import Charity from '../models/Charity';
import User from '../models/User';

export const getAllCharities = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search, featured } = req.query;
    const filter: any = {};

    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }
    if (featured === 'true') {
      filter.featured = true;
    }

    const charities = await Charity.find(filter).sort({ featured: -1, name: 1 });
    res.json(charities);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const getCharityById = async (req: Request, res: Response): Promise<void> => {
  try {
    const charity = await Charity.findById(req.params.id);
    if (!charity) {
      res.status(404).json({ message: 'Charity not found.' });
      return;
    }
    res.json(charity);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const selectCharity = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { charityId, percentage } = req.body;

    if (!charityId) {
      res.status(400).json({ message: 'charityId is required.' });
      return;
    }

    const pct = percentage || 10;
    if (pct < 10) {
      res.status(400).json({ message: 'Minimum charity contribution is 10%.' });
      return;
    }

    const charity = await Charity.findById(charityId);
    if (!charity) {
      res.status(404).json({ message: 'Charity not found.' });
      return;
    }

    await User.findByIdAndUpdate(userId, {
      charitySelection: { charityId, percentage: pct },
    });

    res.json({ message: 'Charity selected.', charityId, percentage: pct });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// Admin only
export const createCharity = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description, mediaUrl, upcomingEvents, featured } = req.body;
    const charity = await Charity.create({ name, description, mediaUrl, upcomingEvents, featured });
    res.status(201).json(charity);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const updateCharity = async (req: Request, res: Response): Promise<void> => {
  try {
    const charity = await Charity.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!charity) {
      res.status(404).json({ message: 'Charity not found.' });
      return;
    }
    res.json(charity);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const deleteCharity = async (req: Request, res: Response): Promise<void> => {
  try {
    const charity = await Charity.findByIdAndDelete(req.params.id);
    if (!charity) {
      res.status(404).json({ message: 'Charity not found.' });
      return;
    }
    res.json({ message: 'Charity deleted.' });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};
