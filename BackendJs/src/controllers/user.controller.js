import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/user.model.js';

// Shared cookie options for access & refresh tokens
function getCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  };
}

// Generate access + refresh tokens and persist refresh token on user
async function issueTokensForUser(user) {
  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });
  return { accessToken, refreshToken };
}

// POST /api/v1/users/register
export const registerUser = asyncHandler(async (req, res) => {
  const { username, email, fullName, password } = req.body;

  const existingUser = await User.findOne({ $or: [{ email }, { username }] });
  if (existingUser) {
    throw new ApiError(409, 'User with this email or username already exists');
  }

  const createdUser = await User.create({ username, email, fullName, password });
  return res.status(201).json(new ApiResponse(201, { user: createdUser }, 'User registered'));
});

// POST /api/v1/users/login
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Explicitly select password since it is excluded by default
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const { accessToken, refreshToken } = await issueTokensForUser(user);
  const cookieOptions = getCookieOptions();

  return res
    .status(200)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        { user: user.toJSON(), accessToken, refreshToken },
        'Logged in successfully'
      )
    );
});

// POST /api/v1/users/logout
export const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $set: { refreshToken: null } });
  const cookieOptions = getCookieOptions();

  return res
    .status(200)
    .clearCookie('accessToken', cookieOptions)
    .clearCookie('refreshToken', cookieOptions)
    .json(new ApiResponse(200, null, 'Logged out successfully'));
});

// POST /api/v1/users/refresh-token
export const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!incomingToken) {
    throw new ApiError(401, 'Unauthorized: refresh token missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(incomingToken, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    throw new ApiError(401, 'Unauthorized: invalid or expired refresh token');
  }

  // Verify token matches the latest stored refresh token (prevents reuse)
  const user = await User.findById(decoded._id).select('+refreshToken');
  if (!user || user.refreshToken !== incomingToken) {
    throw new ApiError(401, 'Unauthorized: refresh token revoked or mismatched');
  }

  const { accessToken, refreshToken } = await issueTokensForUser(user);
  const cookieOptions = getCookieOptions();

  return res
    .status(200)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json(
      new ApiResponse(200, { accessToken, refreshToken }, 'Access token refreshed')
    );
});

// GET /api/v1/users/me
export const getCurrentUser = asyncHandler(async (req, res) => {
  return res.status(200).json(new ApiResponse(200, { user: req.user }, 'Current user fetched'));
});

// PATCH /api/v1/users/me
export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName } = req.body;

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { fullName } },
    { returnDocument: 'after', runValidators: true }
  );

  return res
    .status(200)
    .json(new ApiResponse(200, { user: updatedUser }, 'Profile updated successfully'));
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
