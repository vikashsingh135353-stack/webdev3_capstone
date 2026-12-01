import mongoose from 'mongoose';
import { config } from './config.js';
import './models/index.js';

export async function connectDb(uri = config.mongoUri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  // Build indexes before serving traffic: the "one vote per user" rule depends on one.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  return mongoose.connection;
}

export const disconnectDb = () => mongoose.disconnect();
