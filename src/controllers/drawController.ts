import { Request, Response } from 'express';
import Draw from '../models/Draw';
import User from '../models/User';
import Subscription from '../models/Subscription';
import { sendDrawResultEmail, sendWinnerAlertEmail } from '../services/mailService';

// Helper: generate 5 random numbers between 1-45
const generateWinningNumbers = (): number[] => {
  const nums = new Set<number>();
  while (nums.size < 5) {
    nums.add(Math.floor(Math.random() * 45) + 1);
  }
  return Array.from(nums).sort((a, b) => a - b);
};

// Helper: count matches between user scores and winning numbers
const countMatches = (userScores: number[], winningNumbers: number[]): number => {
  return userScores.filter((s) => winningNumbers.includes(s)).length;
};

// Calculate prize pool based on active subscribers
const calculatePrizePool = async (): Promise<number> => {
  const monthlyPrice = 9.99;
  const yearlyMonthlyEquiv = 7.99;
  const prizePoolPercentage = 0.5; // 50% of subscription revenue goes to prize pool

  const monthlySubs = await Subscription.countDocuments({ status: 'ACTIVE', plan: 'MONTHLY' });
  const yearlySubs = await Subscription.countDocuments({ status: 'ACTIVE', plan: 'YEARLY' });

  const totalRevenue = (monthlySubs * monthlyPrice) + (yearlySubs * yearlyMonthlyEquiv);
  return parseFloat((totalRevenue * prizePoolPercentage).toFixed(2));
};

// Admin: Create a new draw (DRAFT)
export const createDraw = async (req: Request, res: Response): Promise<void> => {
  try {
    const { month, year } = req.body;

    const existing = await Draw.findOne({ month, year });
    if (existing) {
      res.status(400).json({ message: 'A draw already exists for this month/year.' });
      return;
    }

    // Check for jackpot rollover from previous month
    let rollover = 0;
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const prevDraw = await Draw.findOne({ month: prevMonth, year: prevYear, status: 'PUBLISHED' });

    if (prevDraw) {
      const had5Winner = prevDraw.winners.some((w: any) => w.matchType === '5_MATCH');
      if (!had5Winner) {
        rollover = prevDraw.jackpotRolloverFromLastMonth + (prevDraw.totalPrizePool * 0.4);
      }
    }

    const prizePool = await calculatePrizePool();

    const draw = await Draw.create({
      month,
      year,
      totalPrizePool: prizePool,
      jackpotRolloverFromLastMonth: parseFloat(rollover.toFixed(2)),
      status: 'DRAFT',
    });

    res.status(201).json(draw);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// Admin: Run simulation (does NOT save winners, just previews results)
export const simulateDraw = async (req: Request, res: Response): Promise<void> => {
  try {
    const draw = await Draw.findById(req.params.id);
    if (!draw) {
      res.status(404).json({ message: 'Draw not found.' });
      return;
    }

    const winningNumbers = generateWinningNumbers();

    // Get all active subscribers with 5 scores
    const activeSubIds = await Subscription.find({ status: 'ACTIVE' }).select('userId');
    const userIds = activeSubIds.map((s) => s.userId);
    const users = await User.find({ _id: { $in: userIds }, 'scores.4': { $exists: true } });

    const results: any[] = [];

    for (const user of users) {
      const userScoreValues = user.scores.map((s: any) => s.value);
      const matches = countMatches(userScoreValues, winningNumbers);

      if (matches >= 3) {
        let matchType = '3_MATCH';
        if (matches === 5) matchType = '5_MATCH';
        else if (matches === 4) matchType = '4_MATCH';

        results.push({
          userId: user._id,
          userName: user.name,
          userScores: userScoreValues,
          matchType,
          matchCount: matches,
        });
      }
    }

    // Calculate payouts
    const pool = draw.totalPrizePool + draw.jackpotRolloverFromLastMonth;
    const fiveWinners = results.filter((r) => r.matchType === '5_MATCH');
    const fourWinners = results.filter((r) => r.matchType === '4_MATCH');
    const threeWinners = results.filter((r) => r.matchType === '3_MATCH');

    const jackpotPool = pool * 0.4;
    const fourPool = pool * 0.35;
    const threePool = pool * 0.25;

    res.json({
      simulation: true,
      winningNumbers,
      prizePool: pool,
      breakdown: {
        jackpot: { pool: jackpotPool, winners: fiveWinners.length, perWinner: fiveWinners.length > 0 ? parseFloat((jackpotPool / fiveWinners.length).toFixed(2)) : 0 },
        fourMatch: { pool: fourPool, winners: fourWinners.length, perWinner: fourWinners.length > 0 ? parseFloat((fourPool / fourWinners.length).toFixed(2)) : 0 },
        threeMatch: { pool: threePool, winners: threeWinners.length, perWinner: threeWinners.length > 0 ? parseFloat((threePool / threeWinners.length).toFixed(2)) : 0 },
      },
      allWinners: results,
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// Admin: Publish draw — generates numbers, finds winners, saves everything
export const publishDraw = async (req: Request, res: Response): Promise<void> => {
  try {
    const draw = await Draw.findById(req.params.id);
    if (!draw) {
      res.status(404).json({ message: 'Draw not found.' });
      return;
    }
    if (draw.status === 'PUBLISHED') {
      res.status(400).json({ message: 'Draw already published.' });
      return;
    }

    const winningNumbers = generateWinningNumbers();
    draw.winningNumbers = winningNumbers;

    const activeSubIds = await Subscription.find({ status: 'ACTIVE' }).select('userId');
    const userIds = activeSubIds.map((s) => s.userId);
    const users = await User.find({ _id: { $in: userIds }, 'scores.4': { $exists: true } });

    const pool = draw.totalPrizePool + draw.jackpotRolloverFromLastMonth;
    const winners: any[] = [];

    const fiveMatchUsers: any[] = [];
    const fourMatchUsers: any[] = [];
    const threeMatchUsers: any[] = [];

    for (const user of users) {
      const userScoreValues = user.scores.map((s: any) => s.value);
      const matches = countMatches(userScoreValues, winningNumbers);

      if (matches === 5) fiveMatchUsers.push(user);
      else if (matches === 4) fourMatchUsers.push(user);
      else if (matches === 3) threeMatchUsers.push(user);
    }

    const jackpotPool = pool * 0.4;
    const fourPool = pool * 0.35;
    const threePool = pool * 0.25;

    for (const u of fiveMatchUsers) {
      winners.push({
        userId: u._id,
        matchType: '5_MATCH',
        payoutAmount: parseFloat((jackpotPool / fiveMatchUsers.length).toFixed(2)),
      });
    }
    for (const u of fourMatchUsers) {
      winners.push({
        userId: u._id,
        matchType: '4_MATCH',
        payoutAmount: parseFloat((fourPool / fourMatchUsers.length).toFixed(2)),
      });
    }
    for (const u of threeMatchUsers) {
      winners.push({
        userId: u._id,
        matchType: '3_MATCH',
        payoutAmount: parseFloat((threePool / threeMatchUsers.length).toFixed(2)),
      });
    }

    draw.winners = winners as any;
    draw.status = 'PUBLISHED';
    await draw.save();

    // Notify Winners
    const winnerIds = winners.map(w => w.userId.toString());
    const winnerAmountMap = new Map(winners.map(w => [w.userId.toString(), w.payoutAmount]));
    
    for (const u of [...fiveMatchUsers, ...fourMatchUsers, ...threeMatchUsers]) {
        const amount = winnerAmountMap.get(u._id.toString()) || 0;
        await sendWinnerAlertEmail(u.name, u.email, amount);
    }

    // Notify other active participants who didn't win
    const nonWinnerActiveSubs = users.filter(u => !winnerIds.includes(u._id.toString()));
    for (const u of nonWinnerActiveSubs) {
        await sendDrawResultEmail(u.email, draw.month, draw.year);
    }

    res.json(draw);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// Public: Get published draws
export const getPublishedDraws = async (req: Request, res: Response): Promise<void> => {
  try {
    const draws = await Draw.find({ status: 'PUBLISHED' }).sort({ year: -1, month: -1 }).limit(12);
    res.json(draws);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// Admin: Get all draws
export const getAllDraws = async (req: Request, res: Response): Promise<void> => {
  try {
    const draws = await Draw.find().sort({ year: -1, month: -1 });
    res.json(draws);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};
