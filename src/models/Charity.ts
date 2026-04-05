import mongoose from 'mongoose';

const charitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    mediaUrl: {
      type: String,
    },
    upcomingEvents: [
      {
        type: String,
      },
    ],
    featured: {
      type: Boolean,
      default: false,
    },
    totalRaised: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Charity = mongoose.model('Charity', charitySchema);

export default Charity;
