import fs from 'fs/promises';
import path from 'path';
import { pathToFileURL } from 'url';
import { Worker, UnrecoverableError } from 'bullmq';
import IORedis from 'ioredis';

import { VIDEO_STATUS } from '../constants.js';
import { Video } from '../models/video.model.js';
import { Clip } from '../models/clip.model.js';
import { User } from '../models/user.model.js';
import { logger } from '../utils/logger.js';
import {
  downloadYouTubeVideo,
  extractAudioForTranscription,
  fetchYouTubeMetadata,
  renderVerticalClip
} from '../utils/mediaRunner.js';
import { generateAssSubtitles } from '../utils/subtitleGenerator.js';
import { buildClipStorageKey, uploadClipFile } from '../utils/storage.js';
import { transcribeAudioFile } from '../utils/transcriptionService.js';
import { detectHighlightClips } from '../utils/highlightService.js';
import { VIDEO_QUEUE_NAME } from './queue.js';

// Permanent failures that should not be retried by BullMQ
export class NonRetryableError extends UnrecoverableError {
  constructor(message) {
    super(message);
    this.name = 'NonRetryableError';
  }
}

// Update Video document status and progress safely
async function updateVideoProgress(videoId, status, progress, extra = {}) {
  await Video.findByIdAndUpdate(videoId, {
    $set: { status, progress, ...extra }
  });
}

// Execute the full video clipping pipeline for a single BullMQ job
export async function processVideoJob(job, deps = {}) {
  const {
    videoId,
    userId,
    youtubeUrl,
    targetClipDurationSec,
    targetQuality,
    requestedClipCount,
    subtitlePreset
  } = job.data;

  const tempRoot = deps.tempRoot || path.resolve('public/temp');
  const jobId = String(job.id || videoId);
  const jobDir = path.resolve(tempRoot, jobId);

  const media = {
    fetchYouTubeMetadata,
    downloadYouTubeVideo,
    extractAudioForTranscription,
    renderVerticalClip,
    ...deps.media
  };
  const ai = {
    transcribeAudioFile,
    detectHighlightClips,
    ...deps.ai
  };
  const storage = {
    uploadClipFile,
    ...deps.storage
  };

  await fs.mkdir(jobDir, { recursive: true });

  try {
    // 1. Metadata check & download
    await updateVideoProgress(videoId, VIDEO_STATUS.DOWNLOADING, 10);
    const meta = await media.fetchYouTubeMetadata(youtubeUrl);

    const maxDuration = Number(process.env.MAX_SOURCE_DURATION_SEC) || 3600;
    if (meta.durationSec > maxDuration) {
      throw new NonRetryableError(
        `Video duration (${meta.durationSec}s) exceeds maximum allowed (${maxDuration}s)`
      );
    }

    await updateVideoProgress(videoId, VIDEO_STATUS.DOWNLOADING, 20, {
      title: meta.title,
      sourceDurationSec: meta.durationSec,
      thumbnailUrl: meta.thumbnailUrl
    });

    const sourceVideoPath = path.join(jobDir, 'source.mp4');
    await media.downloadYouTubeVideo(youtubeUrl, sourceVideoPath, jobDir);

    // 2. Audio extraction & Whisper transcription
    await updateVideoProgress(videoId, VIDEO_STATUS.TRANSCRIBING, 35);
    const audioPath = path.join(jobDir, 'audio.mp3');
    await media.extractAudioForTranscription(sourceVideoPath, audioPath, jobDir);

    const transcriptSegments = await ai.transcribeAudioFile(audioPath);
    if (!transcriptSegments.length) {
      throw new NonRetryableError('No speech detected in video for transcription');
    }

    await updateVideoProgress(videoId, VIDEO_STATUS.ANALYZING, 55, {
      transcriptSegments
    });

    // 3. AI highlight detection
    const highlights = await ai.detectHighlightClips({
      segments: transcriptSegments,
      title: meta.title,
      sourceDurationSec: meta.durationSec,
      targetClipDurationSec,
      requestedClipCount
    });

    if (!highlights.length) {
      throw new NonRetryableError('No valid highlight clips found');
    }

    // 4. Render 9:16 clips with burned-in .ass subtitles & upload
    await updateVideoProgress(videoId, VIDEO_STATUS.RENDERING, 70);
    const createdClips = [];

    for (let i = 0; i < highlights.length; i++) {
      const h = highlights[i];
      const subtitleFilename = `clip_${i}.ass`;
      const subtitlePath = path.join(jobDir, subtitleFilename);
      const outputClipFilename = `clip_${i}.mp4`;
      const outputClipPath = path.join(jobDir, outputClipFilename);

      const assContent = generateAssSubtitles({
        segments: transcriptSegments,
        clipStartSec: h.startTimeSec,
        clipEndSec: h.endTimeSec,
        quality: targetQuality,
        preset: subtitlePreset
      });
      await fs.writeFile(subtitlePath, assContent, 'utf-8');

      await media.renderVerticalClip({
        inputVideoPath: sourceVideoPath,
        outputClipPath,
        subtitleFilename,
        startTimeSec: h.startTimeSec,
        endTimeSec: h.endTimeSec,
        quality: targetQuality,
        jobDir
      });

      const stat = await fs.stat(outputClipPath);
      const storageKey = buildClipStorageKey(userId, videoId, outputClipFilename);
      const uploaded = await storage.uploadClipFile({
        localFilePath: outputClipPath,
        storageKey
      });

      const clipDoc = await Clip.create({
        videoId,
        owner: userId,
        title: h.title,
        summary: h.summary,
        viralScore: h.viralScore,
        startTimeSec: h.startTimeSec,
        endTimeSec: h.endTimeSec,
        durationSec: Math.max(1, h.endTimeSec - h.startTimeSec),
        quality: targetQuality,
        storageKey: uploaded.storageKey,
        videoUrl: uploaded.videoUrl,
        fileSizeBytes: stat.size
      });
      createdClips.push(clipDoc);

      const stepProgress = 70 + Math.round(((i + 1) / highlights.length) * 25);
      await updateVideoProgress(videoId, VIDEO_STATUS.RENDERING, stepProgress);
    }

    // Increment user's monthly clip usage counter
    await User.findByIdAndUpdate(userId, {
      $inc: { clipsUsedThisMonth: createdClips.length }
    });

    await updateVideoProgress(videoId, VIDEO_STATUS.COMPLETED, 100, {
      errorMessage: null
    });

    return { clipCount: createdClips.length };
  } catch (error) {
    const safeMessage = String(error.message || 'Video processing failed').slice(0, 500);
    await Video.findByIdAndUpdate(videoId, {
      $set: {
        status: VIDEO_STATUS.FAILED,
        errorMessage: safeMessage
      }
    });
    logger.error('Video processing job failed', { videoId, jobId, error: safeMessage });
    throw error;
  } finally {
    // Always remove temporary job workspace on success or failure
    await fs.rm(jobDir, { recursive: true, force: true });
  }
}

// Remove stale orphaned temp directories older than maxAgeMs
export async function cleanupOrphanTempDirs(
  tempRoot = path.resolve('public/temp'),
  maxAgeMs = 2 * 60 * 60 * 1000
) {
  let entries = [];
  try {
    entries = await fs.readdir(tempRoot, { withFileTypes: true });
  } catch {
    return 0;
  }

  let removed = 0;
  const now = Date.now();
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const fullPath = path.join(tempRoot, entry.name);
    const stat = await fs.stat(fullPath);
    if (now - stat.mtimeMs > maxAgeMs) {
      await fs.rm(fullPath, { recursive: true, force: true });
      removed++;
    }
  }
  return removed;
}

// Start standalone BullMQ worker process
export function startVideoWorker() {
  const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null
  });
  const concurrency = Number(process.env.WORKER_CONCURRENCY) || 2;

  const worker = new Worker(VIDEO_QUEUE_NAME, (job) => processVideoJob(job), {
    connection,
    concurrency
  });

  worker.on('completed', (job) => {
    logger.info('Worker completed job', { jobId: job.id });
  });

  worker.on('failed', (job, err) => {
    logger.error('Worker job failed', { jobId: job?.id, error: err.message });
  });

  return { worker, connection };
}

// Run worker directly when invoked via `node src/workers/videoProcessor.js`
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startVideoWorker();
}
