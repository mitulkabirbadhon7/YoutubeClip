import { z } from 'zod';

// Validation schema for user registration
export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-z0-9_]+$/, 'Username may only contain lowercase letters, numbers, and underscores'),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  fullName: z.string().trim().min(1, 'Full name is required').max(80, 'Full name too long'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
});

// Validation schema for user login
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

// Validation schema for updating allowed profile fields
export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(80, 'Full name too long')
});
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
