import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../../src/app.js';
import { User } from '../../src/models/user.model.js';

describe('Video Endpoint Security (Injection, SSRF, Auth, Param Validation)', () => {
  let mongoServer;
  let token;

  beforeAll(async () => {
    process.env.ACCESS_TOKEN_SECRET = 'test_access_secret_1234567890';
    process.env.REFRESH_TOKEN_SECRET = 'test_refresh_secret_1234567890';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    await request(app).post('/api/v1/users/register').send({
      username: 'sec_user',
      email: 'sec@example.com',
      fullName: 'Sec User',
      password: 'StrongPassword123!'
    });
    const loginRes = await request(app).post('/api/v1/users/login').send({
      email: 'sec@example.com',
      password: 'StrongPassword123!'
    });
    token = loginRes.body.data.accessToken;
  });

  afterAll(async () => {
    await User.deleteMany({});
    await mongoose.connection.close();
    await mongoServer.stop();
  });

  it('rejects unauthenticated requests to /api/v1/videos with 401', async () => {
    const res = await request(app).get('/api/v1/videos');
    expect(res.statusCode).toBe(401);
  });

  it('blocks command injection and SSRF URLs with 400', async () => {
    const maliciousUrls = [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ;rm -rf /',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ$(whoami)',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ --exec "calc.exe"',
      'http://169.254.169.254/latest/meta-data/',
      'http://127.0.0.1:8000/api/v1/health'
    ];

    for (const youtubeUrl of maliciousUrls) {
      const res = await request(app)
        .post('/api/v1/videos')
        .set('Authorization', `Bearer ${token}`)
        .send({ youtubeUrl, targetClipDurationSec: 30 });

      expect(res.statusCode).toBe(400);
    }
  });

  it('rejects malformed ObjectId params with 400 instead of 500', async () => {
    const res = await request(app)
      .get('/api/v1/videos/not-a-valid-objectid')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(400);
  });
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
