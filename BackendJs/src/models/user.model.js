import crypto from 'crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DEFAULT_MONTHLY_CLIP_QUOTA, USER_ROLES } from '../constants.js';

// Compute start of next calendar month for quota resets
function getNextMonthStart() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-z0-9_]+$/
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },
    refreshToken: {
      type: String,
      default: null,
      select: false
    },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      default: USER_ROLES.USER
    },
    monthlyClipQuota: {
      type: Number,
      default: DEFAULT_MONTHLY_CLIP_QUOTA,
      min: 0
    },
    clipsUsedThisMonth: {
      type: Number,
      default: 0,
      min: 0
    },
    quotaResetAt: {
      type: Date,
      default: getNextMonthStart
    }
  },
  {
    timestamps: true,
    toJSON: {
      // Strip sensitive fields whenever user is serialized
      transform(_doc, ret) {
        delete ret.password;
        delete ret.refreshToken;
        return ret;
      }
    }
  }
);

// Hash password before saving only if it was modified
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare plain password against stored bcrypt hash
userSchema.methods.isPasswordCorrect = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// Create short-lived JWT access token
userSchema.methods.generateAccessToken = function () {
  return jwt.sign(
    {
      _id: this._id.toString(),
      email: this.email,
      username: this.username,
      role: this.role
    },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m' }
  );
};

// Create long-lived JWT refresh token with unique jti for safe rotation
userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    { _id: this._id.toString(), jti: crypto.randomUUID() },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d' }
  );
};

export const User = mongoose.model('User', userSchema);
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
