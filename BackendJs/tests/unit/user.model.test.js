import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { User } from '../../src/models/user.model.js';

describe('User Model', () => {
  let mongoServer;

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

  it('hashes password before save and verifies password correctly', async () => {
    const user = await User.create({
      username: 'creator_one',
      email: 'creator@example.com',
      fullName: 'Creator One',
      password: 'Password123!'
    });

    // Reload with +password since it is select: false by default
    const saved = await User.findById(user._id).select('+password');
    expect(saved.password).not.toBe('Password123!');
    expect(await saved.isPasswordCorrect('Password123!')).toBe(true);
    expect(await saved.isPasswordCorrect('WrongPass')).toBe(false);

    // Ensure toJSON strips sensitive fields
    const json = user.toJSON();
    expect(json.password).toBeUndefined();
    expect(json.refreshToken).toBeUndefined();
  });

  it('generates valid access and refresh JWTs', async () => {
    const user = await User.create({
      username: 'creator_two',
      email: 'two@example.com',
      fullName: 'Creator Two',
      password: 'Password123!'
    });

    const access = user.generateAccessToken();
    const refresh = user.generateRefreshToken();

    expect(typeof access).toBe('string');
    expect(typeof refresh).toBe('string');
    expect(access.split('.')).toHaveLength(3);
    expect(refresh.split('.')).toHaveLength(3);
  });
});
