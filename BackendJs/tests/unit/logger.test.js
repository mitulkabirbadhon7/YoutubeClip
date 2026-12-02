import { redact } from '../../src/utils/logger.js';

describe('logger.redact', () => {
  it('redacts sensitive fields recursively while preserving safe metadata', () => {
    const input = {
      userId: 'u1',
      password: 'secret-password',
      nested: {
        refreshToken: 'rt-123',
        openai_api_key: 'sk-test',
        status: 'queued'
      }
    };

    const output = redact(input);

    expect(output).toEqual({
      userId: 'u1',
      password: '[REDACTED]',
      nested: {
        refreshToken: '[REDACTED]',
        openai_api_key: '[REDACTED]',
        status: 'queued'
      }
    });
  });
});
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
