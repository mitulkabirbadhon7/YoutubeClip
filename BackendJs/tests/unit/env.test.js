import { validateEnv } from '../../src/utils/env.js';

describe('validateEnv', () => {
  const validEnv = {
    NODE_ENV: 'test',
    PORT: '8000',
    CORS_ORIGIN: 'http://localhost:5173',
    MONGODB_URI: 'mongodb://localhost:27017/youtube_clip',
    ACCESS_TOKEN_SECRET: 'super_secret_access_key_123456',
    REFRESH_TOKEN_SECRET: 'super_secret_refresh_key_123456'
  };

  it('parses and returns valid environment configuration', () => {
    const parsed = validateEnv(validEnv);

    expect(parsed.PORT).toBe(8000);
    expect(parsed.NODE_ENV).toBe('test');
    expect(parsed.STORAGE_PROVIDER).toBe('local');
    expect(parsed.WORKER_CONCURRENCY).toBe(2);
  });

  it('throws when required variables are missing or too short', () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        MONGODB_URI: '',
        ACCESS_TOKEN_SECRET: 'short'
      })
    ).toThrow(/Environment validation failed/);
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
