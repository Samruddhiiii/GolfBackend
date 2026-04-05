import mongoose from 'mongoose';

const drawSchema = new mongoose.Schema(
  {
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
    },
    totalPrizePool: {
      type: Number,
      default: 0,
    },
    winningNumbers: [
      {
        type: Number,
        min: 1,
        max: 45,
      },
    ],
    status: {
      type: String,
      enum: ['DRAFT', 'SIMULATION', 'PUBLISHED'],
      default: 'DRAFT',
    },
    jackpotRolloverFromLastMonth: {
      type: Number,
      default: 0,
    },
    winners: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        matchType: {
          type: String,
          enum: ['5_MATCH', '4_MATCH', '3_MATCH'],
        },
        payoutAmount: {
          type: Number,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const Draw = mongoose.model('Draw', drawSchema);

export default Draw;
