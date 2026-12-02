import request from 'supertest';
import { app } from '../../src/app.js';

describe('Health & Core App Integration', () => {
  it('GET /api/v1/health returns 200 and standardized ApiResponse', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.statusCode).toBe(200);
    expect(res.body.message).toBe('Service healthy');
    expect(res.body.data).toMatchObject({
      status: 'ok',
      db: expect.any(String),
      uptimeSec: expect.any(Number),
      timestamp: expect.any(String)
    });
  });

  it('returns 404 ApiError envelope for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nonexistent');

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.statusCode).toBe(404);
    expect(res.body.message).toContain('Route not found');
  });

  it('sets security headers via helmet', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
  });
});
<<<<<<< HEAD

=======
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
