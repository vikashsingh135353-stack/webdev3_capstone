import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// One document per live refresh token, so tokens can be rotated and revoked.
const sessionSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true, index: true },
  tokenId: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const Session = mongoose.model('Session', sessionSchema);
