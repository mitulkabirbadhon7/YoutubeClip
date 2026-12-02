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
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
