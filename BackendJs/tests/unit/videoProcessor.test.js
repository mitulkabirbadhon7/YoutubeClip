import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { User } from '../../src/models/user.model.js';
import { Video } from '../../src/models/video.model.js';
import { Clip } from '../../src/models/clip.model.js';
import {
  NonRetryableError,
  cleanupOrphanTempDirs,
  processVideoJob
} from '../../src/workers/videoProcessor.js';

describe('videoProcessor worker pipeline', () => {
  let mongoServer;
  let tmpRoot;
  let user;
  let video;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.connection.close();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ytclip-worker-'));
    user = await User.create({
      username: 'worker_user',
      email: 'worker@example.com',
      fullName: 'Worker User',
      password: 'StrongPassword123!'
    });
    video = await Video.create({
      owner: user._id,
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      youtubeVideoId: 'dQw4w9WgXcQ',
      targetClipDurationSec: 30,
      targetQuality: '720p',
      requestedClipCount: 2,
      subtitlePreset: 'bold'
    });
  });

  afterEach(async () => {
    await Clip.deleteMany({});
    await Video.deleteMany({});
    await User.deleteMany({});
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('processes full pipeline, creates Clips, increments quota, and cleans temp dir', async () => {
    const job = {
      id: 'job-happy-1',
      data: {
        videoId: video._id.toString(),
        userId: user._id.toString(),
        youtubeUrl: video.youtubeUrl,
        targetClipDurationSec: 30,
        targetQuality: '720p',
        requestedClipCount: 2,
        subtitlePreset: 'bold'
      }
    };

    const deps = {
      tempRoot: tmpRoot,
      media: {
        fetchYouTubeMetadata: jest.fn().mockResolvedValue({
          title: 'Awesome Podcast',
          durationSec: 120,
          thumbnailUrl: 'https://img/thumb.jpg'
        }),
        downloadYouTubeVideo: jest.fn(async (_url, outPath) => {
          await fs.writeFile(outPath, 'raw-video');
          return outPath;
        }),
        extractAudioForTranscription: jest.fn(async (_inPath, outAudio) => {
          await fs.writeFile(outAudio, 'raw-audio');
          return outAudio;
        }),
        renderVerticalClip: jest.fn(async ({ outputClipPath }) => {
          await fs.writeFile(outputClipPath, 'rendered-mp4-bytes');
          return outputClipPath;
        })
      },
      ai: {
        transcribeAudioFile: jest.fn().mockResolvedValue([
          { start: 0, end: 20, text: 'First great segment' },
          { start: 40, end: 70, text: 'Second great segment' }
        ]),
        detectHighlightClips: jest.fn().mockResolvedValue([
          { title: 'Hook 1', summary: 'Great hook', viralScore: 92, startTimeSec: 0, endTimeSec: 20 },
          { title: 'Hook 2', summary: 'Another hook', viralScore: 85, startTimeSec: 40, endTimeSec: 70 }
        ])
      },
      storage: {
        uploadClipFile: jest.fn(async ({ storageKey }) => ({
          storageKey,
          videoUrl: `https://cdn.example.com/${storageKey}`
        }))
      }
    };

    const result = await processVideoJob(job, deps);
    expect(result).toEqual({ clipCount: 2 });

    const updatedVideo = await Video.findById(video._id);
    expect(updatedVideo.status).toBe('completed');
    expect(updatedVideo.progress).toBe(100);
    expect(updatedVideo.title).toBe('Awesome Podcast');
    expect(updatedVideo.transcriptSegments).toHaveLength(2);

    const clips = await Clip.find({ videoId: video._id });
    expect(clips).toHaveLength(2);
    expect(clips[0].fileSizeBytes).toBeGreaterThan(0);

    const updatedUser = await User.findById(user._id);
    expect(updatedUser.clipsUsedThisMonth).toBe(2);

    // Verify temp jobDir was cleaned up
    await expect(fs.access(path.join(tmpRoot, 'job-happy-1'))).rejects.toThrow();
  });

  it('marks Video failed, throws NonRetryableError when duration exceeds limit, and cleans temp dir', async () => {
    process.env.MAX_SOURCE_DURATION_SEC = '60';
    const job = {
      id: 'job-too-long',
      data: {
        videoId: video._id.toString(),
        userId: user._id.toString(),
        youtubeUrl: video.youtubeUrl,
        targetClipDurationSec: 30,
        targetQuality: '720p',
        requestedClipCount: 2,
        subtitlePreset: 'default'
      }
    };

    const deps = {
      tempRoot: tmpRoot,
      media: {
        fetchYouTubeMetadata: jest.fn().mockResolvedValue({
          title: 'Too Long Video',
          durationSec: 500,
          thumbnailUrl: ''
        })
      }
    };

    await expect(processVideoJob(job, deps)).rejects.toThrow(NonRetryableError);

    const updatedVideo = await Video.findById(video._id);
    expect(updatedVideo.status).toBe('failed');
    expect(updatedVideo.errorMessage).toContain('exceeds maximum allowed');

    // Verify temp jobDir was still cleaned up in finally block
    await expect(fs.access(path.join(tmpRoot, 'job-too-long'))).rejects.toThrow();
    delete process.env.MAX_SOURCE_DURATION_SEC;
  });

  it('cleanupOrphanTempDirs removes stale directories older than maxAgeMs', async () => {
    const staleDir = path.join(tmpRoot, 'stale-job');
    await fs.mkdir(staleDir);
    const oldTime = new Date(Date.now() - 10_000);
    await fs.utimes(staleDir, oldTime, oldTime);

    const removed = await cleanupOrphanTempDirs(tmpRoot, 1000);
    expect(removed).toBe(1);
    await expect(fs.access(staleDir)).rejects.toThrow();
  });
});
