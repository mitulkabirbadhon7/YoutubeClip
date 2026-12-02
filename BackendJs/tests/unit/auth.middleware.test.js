import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { verifyJWT } from '../../src/middlewares/auth.middleware.js';
import { User } from '../../src/models/user.model.js';
import { ApiError } from '../../src/utils/apiError.js';

describe('verifyJWT middleware', () => {
  const secret = 'test_access_secret_1234567890';

  beforeAll(() => {
    process.env.ACCESS_TOKEN_SECRET = secret;
  });

  it('calls next with 401 when token is missing', async () => {
    const req = { header: () => undefined, cookies: {} };
    const next = jest.fn();

    await verifyJWT(req, {}, next);

    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
  });

  it('calls next with 401 when token is invalid', async () => {
    const req = { header: () => 'Bearer invalid.token.here', cookies: {} };
    const next = jest.fn();

    await verifyJWT(req, {}, next);

    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
  });

  it('attaches req.user and calls next() when token and user are valid', async () => {
    const fakeUser = { _id: '507f1f77bcf86cd799439011', email: 'a@b.com' };
    const spy = jest.spyOn(User, 'findById').mockResolvedValue(fakeUser);
    const token = jwt.sign({ _id: fakeUser._id }, secret, { expiresIn: '5m' });

    const req = { header: () => `Bearer ${token}`, cookies: {} };
    const next = jest.fn();

    await verifyJWT(req, {}, next);

    expect(req.user).toEqual(fakeUser);
    expect(next).toHaveBeenCalledWith();
    spy.mockRestore();
  });
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
