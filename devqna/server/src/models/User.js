import mongoose from 'mongoose';
import { ROLES } from '../config.js';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'user' },
    reputation: { type: Number, default: 0, index: true },
    bio: { type: String, default: '', maxlength: 240 },
  },
  { timestamps: true },
);

userSchema.methods.toPublic = function toPublic({ withEmail = false } = {}) {
  return {
    id: this.id,
    username: this.username,
    name: this.name,
    role: this.role,
    reputation: this.reputation,
    bio: this.bio,
    createdAt: this.createdAt,
    ...(withEmail && { email: this.email }),
  };
};

export const User = mongoose.model('User', userSchema);
