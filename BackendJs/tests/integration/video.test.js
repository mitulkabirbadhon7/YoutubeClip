import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../../src/app.js';
import { User } from '../../src/models/user.model.js';
import { Video } from '../../src/models/video.model.js';
import { Clip } from '../../src/models/clip.model.js';
import { setQueueAdapter } from '../../src/workers/queue.js';

describe('Video & Clip Integration (/api/v1/videos)', () => {
  let mongoServer;
  let mockQueue;
  let userAToken;
  let userAId;
  let userBToken;

  async function registerAndLogin(username, email) {
    await request(app).post('/api/v1/users/register').send({
      username,
      email,
      fullName: username,
      password: 'StrongPassword123!'
    });
    const res = await request(app).post('/api/v1/users/login').send({
      email,
      password: 'StrongPassword123!'
    });
    return {
      token: res.body.data.accessToken,
      userId: res.body.data.user._id
    };
  }

  beforeAll(async () => {
    process.env.ACCESS_TOKEN_SECRET = 'test_access_secret_1234567890';
    process.env.REFRESH_TOKEN_SECRET = 'test_refresh_secret_1234567890';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    setQueueAdapter(null);
    await mongoose.connection.close();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    const removedJobs = [];
    mockQueue = {
      add: jest.fn(async () => ({ id: `job-${Date.now()}` })),
      getJob: jest.fn(async (id) => ({
        id,
        remove: jest.fn(async () => removedJobs.push(id))
      })),
      removedJobs
    };
    setQueueAdapter(mockQueue);

    const a = await registerAndLogin('user_a', 'a@example.com');
    userAToken = a.token;
    userAId = a.userId;

    const b = await registerAndLogin('user_b', 'b@example.com');
    userBToken = b.token;
  });

  afterEach(async () => {
    await Clip.deleteMany({});
    await Video.deleteMany({});
    await User.deleteMany({});
  });

  it('POST /videos enqueues job (202) and canonicalizes YouTube URL', async () => {
    const res = await request(app)
      .post('/api/v1/videos')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ?t=10',
        targetClipDurationSec: 30,
        targetQuality: '1080p',
        requestedClipCount: 3,
        subtitlePreset: 'bold'
      });

    expect(res.statusCode).toBe(202);
    expect(res.body.data.video.youtubeUrl).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(res.body.data.video.youtubeVideoId).toBe('dQw4w9WgXcQ');
    expect(res.body.data.video.status).toBe('queued');
    expect(res.body.data.video.bullmqJobId).toBeDefined();
    expect(mockQueue.add).toHaveBeenCalledTimes(1);
  });

  it('rejects submission when monthly clip quota is exceeded (403)', async () => {
    await User.findByIdAndUpdate(userAId, { $set: { clipsUsedThisMonth: 19, monthlyClipQuota: 20 } });

    const res = await request(app)
      .post('/api/v1/videos')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
        targetClipDurationSec: 30,
        requestedClipCount: 3
      });

    expect(res.statusCode).toBe(403);
    expect(mockQueue.add).not.toHaveBeenCalled();
  });

  it('lists videos with pagination & status filter and excludes transcriptSegments', async () => {
    await Video.create([
      {
        owner: userAId,
        youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        youtubeVideoId: 'dQw4w9WgXcQ',
        targetClipDurationSec: 30,
        status: 'completed',
        transcriptSegments: [{ start: 0, end: 5, text: 'Hello' }]
      },
      {
        owner: userAId,
        youtubeUrl: 'https://www.youtube.com/watch?v=9bZkp7q19f0',
        youtubeVideoId: '9bZkp7q19f0',
        targetClipDurationSec: 60,
        status: 'queued'
      }
    ]);

    const res = await request(app)
      .get('/api/v1/videos?page=1&limit=5&status=completed')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.videos).toHaveLength(1);
    expect(res.body.data.videos[0].transcriptSegments).toBeUndefined();
    expect(res.body.data.pagination.totalDocs).toBe(1);
  });

  it('gets video details, status, clip download, deletes clip, and cascades video delete', async () => {
    const video = await Video.create({
      owner: userAId,
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      youtubeVideoId: 'dQw4w9WgXcQ',
      targetClipDurationSec: 30,
      status: 'completed',
      progress: 100,
      bullmqJobId: 'job-123'
    });

    const clip = await Clip.create({
      videoId: video._id,
      owner: userAId,
      title: 'Best Moment',
      viralScore: 95,
      startTimeSec: 10,
      endTimeSec: 40,
      durationSec: 30,
      quality: '720p',
      storageKey: 'clips/best.mp4',
      videoUrl: 'https://cdn.example.com/best.mp4'
    });

    const detailsRes = await request(app)
      .get(`/api/v1/videos/${video._id}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(detailsRes.statusCode).toBe(200);
    expect(detailsRes.body.data.clips).toHaveLength(1);

    const statusRes = await request(app)
      .get(`/api/v1/videos/${video._id}/status`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.body.data.clipCount).toBe(1);

    const downloadRes = await request(app)
      .get(`/api/v1/videos/${video._id}/clips/${clip._id}/download`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(downloadRes.statusCode).toBe(200);
    expect(downloadRes.body.data.downloadUrl).toBe('https://cdn.example.com/best.mp4');

    const delClipRes = await request(app)
      .delete(`/api/v1/videos/${video._id}/clips/${clip._id}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(delClipRes.statusCode).toBe(200);

    const delVideoRes = await request(app)
      .delete(`/api/v1/videos/${video._id}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(delVideoRes.statusCode).toBe(200);
    expect(mockQueue.getJob).toHaveBeenCalledWith('job-123');
    expect(await Video.findById(video._id)).toBeNull();
  });

  it('retries a failed video (202) and rejects retrying non-failed video (400)', async () => {
    const video = await Video.create({
      owner: userAId,
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      youtubeVideoId: 'dQw4w9WgXcQ',
      targetClipDurationSec: 30,
      status: 'failed',
      progress: 30,
      errorMessage: 'Transient error'
    });

    const retryOk = await request(app)
      .post(`/api/v1/videos/${video._id}/retry`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(retryOk.statusCode).toBe(202);
    expect(retryOk.body.data.video.status).toBe('queued');
    expect(retryOk.body.data.video.errorMessage).toBeNull();

    const retryAgain = await request(app)
      .post(`/api/v1/videos/${video._id}/retry`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(retryAgain.statusCode).toBe(400);
  });

  it('enforces ownership (IDOR protection) between User A and User B', async () => {
    const video = await Video.create({
      owner: userAId,
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      youtubeVideoId: 'dQw4w9WgXcQ',
      targetClipDurationSec: 30,
      status: 'failed'
    });

    const bGet = await request(app)
      .get(`/api/v1/videos/${video._id}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(bGet.statusCode).toBe(404);

    const bRetry = await request(app)
      .post(`/api/v1/videos/${video._id}/retry`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(bRetry.statusCode).toBe(404);

    const bDelete = await request(app)
      .delete(`/api/v1/videos/${video._id}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(bDelete.statusCode).toBe(404);
  });
});
