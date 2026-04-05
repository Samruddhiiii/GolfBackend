import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    stripeCustomerId: {
      type: String,
    },
    stripeSubscriptionId: {
      type: String,
    },
    plan: {
      type: String,
      enum: ['MONTHLY', 'YEARLY'],
      required: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'PAST_DUE', 'CANCELED', 'LAPSED'],
      default: 'LAPSED',
    },
    currentPeriodEnd: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

const Subscription = mongoose.model('Subscription', subscriptionSchema);

export default Subscription;
