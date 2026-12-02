import mongoose from 'mongoose';
import { ALLOWED_QUALITIES, CLIP_STATUS } from '../constants.js';

const clipSchema = new mongoose.Schema(
  {
    videoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Video',
      required: true,
      index: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    summary: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },
    viralScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    startTimeSec: {
      type: Number,
      required: true,
      min: 0
    },
    endTimeSec: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        // Ensure clip end timestamp is strictly after start timestamp
        validator(value) {
          return value > this.startTimeSec;
        },
        message: 'endTimeSec must be greater than startTimeSec'
      }
    },
    durationSec: {
      type: Number,
      required: true,
      min: 1
    },
    quality: {
      type: String,
      required: true,
      enum: ALLOWED_QUALITIES
    },
    storageKey: {
      type: String,
      required: true
    },
    videoUrl: {
      type: String,
      required: true
    },
    thumbnailUrl: {
      type: String,
      default: ''
    },
    fileSizeBytes: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: Object.values(CLIP_STATUS),
      default: CLIP_STATUS.READY
    }
  },
  { timestamps: true }
);

// Indexes for fetching a video's top clips and a user's clip library
clipSchema.index({ videoId: 1, viralScore: -1 });
clipSchema.index({ owner: 1, createdAt: -1 });

export const Clip = mongoose.model('Clip', clipSchema);
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
