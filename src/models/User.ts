import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['USER', 'ADMIN'],
      default: 'USER',
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
    },
    charitySelection: {
      charityId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Charity',
      },
      percentage: {
        type: Number,
        min: 10,
        default: 10,
      },
    },
    scores: [
      {
        value: {
          type: Number,
          min: 1,
          max: 45,
          required: true,
        },
        date: {
          type: Date,
          required: true,
        },
        enteredAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', function () {
  if (this.scores && this.scores.length > 5) {
    this.scores = this.scores.slice(-5) as any;
  }
});

const User = mongoose.model('User', userSchema);

export default User;
