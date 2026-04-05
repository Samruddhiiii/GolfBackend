import { Request, Response } from 'express';
import User from '../models/User';
import Subscription from '../models/Subscription';
import Charity from '../models/Charity';
import Draw from '../models/Draw';

export const getPlatformStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const totalUsers = await User.countDocuments();
    const activeSubscribers = await Subscription.countDocuments({ status: 'ACTIVE' });
    const totalCharities = await Charity.countDocuments();
    
    // Aggregate total prize money from all PUBLISHED draws
    const publishedDraws = await Draw.find({ status: 'PUBLISHED' });
    const totalPrizePoolDistributed = publishedDraws.reduce((acc, draw) => {
      const drawWinnersTotal = draw.winners.reduce((sum, w) => sum + (w.payoutAmount || 0), 0);
      return acc + drawWinnersTotal;
    }, 0);

    // Aggregate total raised by all charities
    const charities = await Charity.find();
    const totalCharityRaised = charities.reduce((acc, c) => acc + (c.totalRaised || 0), 0);

    res.json({
      totalUsers,
      activeSubscribers,
      totalCharities,
      totalPrizePoolDistributed: parseFloat(totalPrizePoolDistributed.toFixed(2)),
      totalCharityRaised: parseFloat(totalCharityRaised.toFixed(2)),
      totalDraws: publishedDraws.length,
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};
