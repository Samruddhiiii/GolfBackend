import mongoose from 'mongoose';

const winnerVerificationSchema = new mongoose.Schema(
  {
    drawId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Draw',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    proofImageUrl: {
      type: String,
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'PAID'],
      default: 'PENDING',
    },
    adminNotes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const WinnerVerification = mongoose.model('WinnerVerification', winnerVerificationSchema);

export default WinnerVerification;
