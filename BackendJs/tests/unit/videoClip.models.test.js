import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Video } from '../../src/models/video.model.js';
import { Clip } from '../../src/models/clip.model.js';

describe('Video & Clip Models', () => {
  let mongoServer;
  const ownerId = new mongoose.Types.ObjectId();

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.connection.close();
    await mongoServer.stop();
  });

  afterEach(async () => {
    await Clip.deleteMany({});
    await Video.deleteMany({});
  });

  it('creates a valid Video with default queued status and progress 0', async () => {
    const video = await Video.create({
      owner: ownerId,
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      youtubeVideoId: 'dQw4w9WgXcQ',
      targetClipDurationSec: 30,
      targetQuality: '1080p',
      requestedClipCount: 3
    });

    expect(video.status).toBe('queued');
    expect(video.progress).toBe(0);
    expect(video.subtitlePreset).toBe('default');
  });

  it('rejects Clip where endTimeSec <= startTimeSec', async () => {
    const video = await Video.create({
      owner: ownerId,
      youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      youtubeVideoId: 'dQw4w9WgXcQ',
      targetClipDurationSec: 30
    });

    await expect(
      Clip.create({
        videoId: video._id,
        owner: ownerId,
        title: 'Invalid Clip',
        startTimeSec: 50,
        endTimeSec: 40,
        durationSec: 10,
        quality: '720p',
        storageKey: 'clips/test.mp4',
        videoUrl: 'https://cdn.example.com/test.mp4'
      })
    ).rejects.toThrow(/endTimeSec must be greater than startTimeSec/);
  });
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
