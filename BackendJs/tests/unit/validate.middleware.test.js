import { jest } from '@jest/globals';
import { z } from 'zod';
import { validate } from '../../src/middlewares/validate.middleware.js';
import { ApiError } from '../../src/utils/apiError.js';

describe('validate middleware', () => {
  const schema = z.object({
    name: z.string().trim().min(2)
  });

  it('sanitizes req.body and calls next() on valid input', () => {
    const req = { body: { name: '  Alice  ', extra: 'ignored' } };
    const next = jest.fn();

    validate(schema)(req, {}, next);

    expect(req.body).toEqual({ name: 'Alice' });
    expect(next).toHaveBeenCalledWith();
  });

  it('forwards 400 ApiError to next() on invalid input', () => {
    const req = { body: { name: 'A' } };
    const next = jest.fn();

    validate(schema)(req, {}, next);

    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(400);
    expect(err.errors[0].field).toBe('name');
  });
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
