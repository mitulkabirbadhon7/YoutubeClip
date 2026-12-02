import mongoose from 'mongoose';
import { DB_NAME } from '../constants.js';
import { logger } from '../utils/logger.js';

// Connect to MongoDB using Mongoose
export async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB');
  }

  try {
    const connectionInstance = await mongoose.connect(mongoUri, {
      dbName: DB_NAME
    });
    logger.info('MongoDB connected', {
      host: connectionInstance.connection.host,
      name: connectionInstance.connection.name
    });
    return connectionInstance;
  } catch (error) {
    logger.error('MongoDB connection failed', { error: error.message });
    throw error;
  }
}

// Map Mongoose readyState number to readable status
export function getDBStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  return states[mongoose.connection.readyState] || 'unknown';
}
<<<<<<< HEAD

=======
<<<<<<< HEAD
=======
<<<<<<< HEAD

=======
>>>>>>> fbe5a6d1946c5ae8a268c84e6e3063db22227490
>>>>>>> ce2bdbf6811e55718d3f7b2015a794268edd78c8
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
