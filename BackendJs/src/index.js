import 'dotenv/config';
import mongoose from 'mongoose';
import { validateEnv } from './utils/env.js';
import { connectDB } from './db/index.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';
<<<<<<< HEAD
import { closeVideoQueue } from './workers/queue.js';
=======
<<<<<<< HEAD
import { closeVideoQueue } from './workers/queue.js';
=======
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278

async function startServer() {
  // Validate required env vars before booting
  const env = validateEnv(process.env);
  await connectDB(env.MONGODB_URI);

  // Start Express HTTP server
  const app = createApp(env.CORS_ORIGIN);
  const server = app.listen(env.PORT, () => {
    logger.info('Server listening', { port: env.PORT, env: env.NODE_ENV });
  });

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
  // Gracefully close HTTP server, BullMQ queue, and DB on exit signals
  const shutdown = async (signal) => {
    logger.info('Shutdown signal received', { signal });
    server.close(async () => {
      await closeVideoQueue();
      await mongoose.connection.close();
      logger.info('HTTP server, queue, and MongoDB connection closed');
<<<<<<< HEAD
=======
=======
  // Gracefully close HTTP server and DB on exit signals
  const shutdown = async (signal) => {
    logger.info('Shutdown signal received', { signal });
    server.close(async () => {
      await mongoose.connection.close();
      logger.info('HTTP server and MongoDB connection closed');
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.error('Failed to start server', { error: err.message });
  process.exit(1);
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
