import mongoose from 'mongoose';
import {
  ALLOWED_CLIP_DURATIONS_SEC,
  ALLOWED_QUALITIES,
  ALLOWED_SUBTITLE_PRESETS,
  MAX_CLIPS_PER_VIDEO,
  VIDEO_STATUS
} from '../constants.js';

// Embedded transcript segment sub-schema (no separate _id per segment)
const transcriptSegmentSchema = new mongoose.Schema(
  {
    start: { type: Number, required: true, min: 0 },
    end: { type: Number, required: true, min: 0 },
    text: { type: String, required: true }
  },
  { _id: false }
);

const videoSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    youtubeUrl: {
      type: String,
      required: true,
      trim: true
    },
    youtubeVideoId: {
      type: String,
      required: true,
      match: /^[a-zA-Z0-9_-]{11}$/
    },
    title: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200
    },
    sourceDurationSec: {
      type: Number,
      default: 0,
      min: 0
    },
    thumbnailUrl: {
      type: String,
      default: ''
    },
    targetClipDurationSec: {
      type: Number,
      required: true,
      enum: ALLOWED_CLIP_DURATIONS_SEC
    },
    targetQuality: {
      type: String,
      required: true,
      enum: ALLOWED_QUALITIES,
      default: '720p'
    },
    requestedClipCount: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_CLIPS_PER_VIDEO,
      default: 3
    },
    subtitlePreset: {
      type: String,
      enum: ALLOWED_SUBTITLE_PRESETS,
      default: 'default'
    },
    status: {
      type: String,
      enum: Object.values(VIDEO_STATUS),
      default: VIDEO_STATUS.QUEUED
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    bullmqJobId: {
      type: String,
      default: null
    },
    errorMessage: {
      type: String,
      default: null,
      maxlength: 500
    },
    transcriptSegments: {
      type: [transcriptSegmentSchema],
      default: []
    }
  },
  { timestamps: true }
);

// Compound indexes for user history pagination and worker/ops monitoring
videoSchema.index({ owner: 1, createdAt: -1 });
videoSchema.index({ status: 1, createdAt: -1 });

export const Video = mongoose.model('Video', videoSchema);
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
