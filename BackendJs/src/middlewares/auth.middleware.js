import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/user.model.js';

// Verify JWT from Authorization Bearer header or accessToken cookie
export const verifyJWT = asyncHandler(async (req, _res, next) => {
  const authHeader = req.header('Authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const token = req.cookies?.accessToken || bearerToken;

  if (!token) {
    throw new ApiError(401, 'Unauthorized: access token missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
  } catch {
    throw new ApiError(401, 'Unauthorized: invalid or expired access token');
  }

  const user = await User.findById(decoded._id);
  if (!user) {
    throw new ApiError(401, 'Unauthorized: user not found');
  }

  // Attach authenticated user to request
  req.user = user;
  next();
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
