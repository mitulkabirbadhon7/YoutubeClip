import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { JSON_BODY_LIMIT } from './constants.js';
import { ApiError } from './utils/apiError.js';
import { errorHandler } from './middlewares/error.middleware.js';
import healthRouter from './routes/health.routes.js';
<<<<<<< HEAD
import userRouter from './routes/user.routes.js';
import videoRouter from './routes/video.routes.js';
=======
<<<<<<< HEAD
import userRouter from './routes/user.routes.js';
import videoRouter from './routes/video.routes.js';
=======
<<<<<<< HEAD
import userRouter from './routes/user.routes.js';
=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278

export function createApp(corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173') {
  const app = express();

  // Set security HTTP headers
  app.use(helmet());

  // Allow only configured frontend origins with cookies
  const allowedOrigins = corsOrigin.split(',').map((origin) => origin.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new ApiError(403, 'CORS origin not allowed'));
      },
      credentials: true
    })
  );

  // Parse JSON, form payloads (with size limit), and cookies
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: JSON_BODY_LIMIT }));
  app.use(cookieParser());

  // Mount API routes
  app.use('/api/v1/health', healthRouter);
<<<<<<< HEAD
  app.use('/api/v1/users', userRouter);
  app.use('/api/v1/videos', videoRouter);
=======
<<<<<<< HEAD
  app.use('/api/v1/users', userRouter);
  app.use('/api/v1/videos', videoRouter);
=======
<<<<<<< HEAD
  app.use('/api/v1/users', userRouter);
=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278

  // Catch unmatched routes as 404
  app.use((req, _res, next) => {
    next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
  });

  // Handle all errors centrally
  app.use(errorHandler);

  return app;
}

export const app = createApp();
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
