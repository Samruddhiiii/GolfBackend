import { Request, Response } from 'express';
import Subscription from '../models/Subscription';
import User from '../models/User';

// Mock Stripe — simulates creating a subscription
const mockStripeCreateSubscription = (plan: string) => {
  const now = new Date();
  const periodEnd = new Date(now);
  if (plan === 'YEARLY') {
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  } else {
    periodEnd.setMonth(periodEnd.getMonth() + 1);
  }
  return {
    stripeCustomerId: 'cus_mock_' + Math.random().toString(36).substring(7),
    stripeSubscriptionId: 'sub_mock_' + Math.random().toString(36).substring(7),
    currentPeriodEnd: periodEnd,
  };
};

export const createSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { plan } = req.body; // 'MONTHLY' or 'YEARLY'

    if (!['MONTHLY', 'YEARLY'].includes(plan)) {
      res.status(400).json({ message: 'Invalid plan. Must be MONTHLY or YEARLY.' });
      return;
    }

    // Check if user already has an active subscription
    const existing = await Subscription.findOne({ userId, status: 'ACTIVE' });
    if (existing) {
      res.status(400).json({ message: 'You already have an active subscription.' });
      return;
    }

    const stripe = mockStripeCreateSubscription(plan);

    const subscription = await Subscription.create({
      userId,
      plan,
      status: 'ACTIVE',
      stripeCustomerId: stripe.stripeCustomerId,
      stripeSubscriptionId: stripe.stripeSubscriptionId,
      currentPeriodEnd: stripe.currentPeriodEnd,
    });

    await User.findByIdAndUpdate(userId, { subscriptionId: subscription._id });

    res.status(201).json(subscription);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const getMySubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const subscription = await Subscription.findOne({ userId }).sort({ createdAt: -1 });

    if (!subscription) {
      res.json({ status: 'NONE' });
      return;
    }

    res.json(subscription);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const cancelSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const subscription = await Subscription.findOne({ userId, status: 'ACTIVE' });

    if (!subscription) {
      res.status(404).json({ message: 'No active subscription found.' });
      return;
    }

    subscription.status = 'CANCELED';
    await subscription.save();

    res.json({ message: 'Subscription canceled.', subscription });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};
