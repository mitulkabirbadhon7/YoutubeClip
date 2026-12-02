import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../../src/app.js';
import { User } from '../../src/models/user.model.js';

describe('User Auth & Profile Integration (/api/v1/users)', () => {
  let mongoServer;

  const sampleUser = {
    username: 'test_creator',
    email: 'creator@example.com',
    fullName: 'Test Creator',
    password: 'StrongPassword123!'
  };

  beforeAll(async () => {
    process.env.ACCESS_TOKEN_SECRET = 'test_access_secret_1234567890';
    process.env.REFRESH_TOKEN_SECRET = 'test_refresh_secret_1234567890';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.connection.close();
    await mongoServer.stop();
  });

  afterEach(async () => {
    await User.deleteMany({});
  });

  it('registers a user (201) and rejects duplicate email/username (409)', async () => {
    const res1 = await request(app).post('/api/v1/users/register').send(sampleUser);
    expect(res1.statusCode).toBe(201);
    expect(res1.body.success).toBe(true);
    expect(res1.body.data.user.email).toBe(sampleUser.email);
    expect(res1.body.data.user.password).toBeUndefined();

    const res2 = await request(app).post('/api/v1/users/register').send(sampleUser);
    expect(res2.statusCode).toBe(409);
    expect(res2.body.success).toBe(false);
  });

  it('rejects invalid registration payload with 400 validation errors', async () => {
    const res = await request(app).post('/api/v1/users/register').send({
      username: 'ab',
      email: 'not-an-email',
      fullName: '',
      password: '123'
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('logs in (200), fetches /me, updates /me, refreshes token, and logs out', async () => {
    await request(app).post('/api/v1/users/register').send(sampleUser);

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
    // Login
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
    const loginRes = await request(app).post('/api/v1/users/login').send({
      email: sampleUser.email,
      password: sampleUser.password
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.data.accessToken).toBeDefined();
    expect(loginRes.body.data.refreshToken).toBeDefined();
    expect(loginRes.headers['set-cookie']).toBeDefined();

    const { accessToken, refreshToken } = loginRes.body.data;

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
    // GET /me
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
    const meRes = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.data.user.username).toBe(sampleUser.username);

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
    // PATCH /me
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
    const patchRes = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ fullName: 'Updated Name' });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.data.user.fullName).toBe('Updated Name');

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
    // Refresh token rotation
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
    const refreshRes = await request(app)
      .post('/api/v1/users/refresh-token')
      .send({ refreshToken });
    expect(refreshRes.statusCode).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeDefined();
    expect(refreshRes.body.data.refreshToken).toBeDefined();

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
    // Old refresh token cannot be reused after rotation
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
    const reuseRes = await request(app)
      .post('/api/v1/users/refresh-token')
      .send({ refreshToken });
    expect(reuseRes.statusCode).toBe(401);

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
    // Logout using latest access token
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
    const logoutRes = await request(app)
      .post('/api/v1/users/logout')
      .set('Authorization', `Bearer ${refreshRes.body.data.accessToken}`);
    expect(logoutRes.statusCode).toBe(200);

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
    // Refresh token fails after logout
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
    const afterLogoutRefresh = await request(app)
      .post('/api/v1/users/refresh-token')
      .send({ refreshToken: refreshRes.body.data.refreshToken });
    expect(afterLogoutRefresh.statusCode).toBe(401);
  });

  it('rejects wrong password (401) and unauthenticated /me (401)', async () => {
    await request(app).post('/api/v1/users/register').send(sampleUser);

    const badLogin = await request(app).post('/api/v1/users/login').send({
      email: sampleUser.email,
      password: 'WrongPassword123!'
    });
    expect(badLogin.statusCode).toBe(401);

    const unauthMe = await request(app).get('/api/v1/users/me');
    expect(unauthMe.statusCode).toBe(401);
  });
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
