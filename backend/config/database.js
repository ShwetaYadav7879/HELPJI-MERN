import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import env from './env.js';
import logger from '../utils/logger.js';
import { seedDemoData } from '../seeds/demoSeed.js';

let memoryServerInstance = null;

/**
 * Connect to MongoDB with automatic dev fallback and demo seeding.
 */
export default async function connectDatabase() {
  try {
    const conn = await mongoose.connect(env.mongodb.uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 3000,
      socketTimeoutMS: 45000,
    });

    logger.info('MongoDB connected', {
      host: conn.connection.host,
      port: conn.connection.port,
      name: conn.connection.name,
    });

    // Seed demo accounts/services once for development or explicitly enabled deployments.
    if (env.isDev || env.seed.enabled) {
      await seedDemoData();
    }

    return conn;
  } catch (error) {
    if (env.isProd) {
      logger.error('MongoDB connection failed in production', { error: error.message });
      throw new Error(
        'MongoDB is unavailable. Set MONGODB_URI to a reachable MongoDB Atlas connection string.'
      );
    }

    if (env.isDev || !process.env.MONGODB_URI) {
      logger.warn(`MongoDB connection failed (${error.message}). Starting embedded MongoMemoryServer for a temporary demo database...`);
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const dbPath = path.join(process.cwd(), 'local-db');
      fs.mkdirSync (dbPath, { recursive: true});
        memoryServerInstance = await MongoMemoryServer.create({
          instance: { dbName: 'helpji', port: 27018, dbPath, storageEngine: 'wiredTiger'},
        });
      const uri = memoryServerInstance.getUri();
      const conn = await mongoose.connect(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
      });

      logger.info('Embedded MongoDB memory server connected successfully', { uri });
      await seedDemoData();
      return conn;
    }

    logger.error('MongoDB connection failed', { error: error.message });
    throw error;
  }
}

/**
 * Disconnect from MongoDB. Used by seed scripts and graceful shutdown.
 */
export async function disconnectDatabase() {
  try {
    await mongoose.connection.close();
    if (memoryServerInstance) {
      await memoryServerInstance.stop();
    }
    logger.info('MongoDB disconnected successfully');
  } catch (error) {
    logger.error('MongoDB disconnection failed', { error: error.message });
  }
}
