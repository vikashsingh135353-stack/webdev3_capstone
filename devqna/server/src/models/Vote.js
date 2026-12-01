import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const voteSchema = new mongoose.Schema(
  {
    answer: { type: ObjectId, ref: 'Answer', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

// One vote per user per answer, enforced by the database even under concurrent requests.
voteSchema.index({ answer: 1, user: 1 }, { unique: true });

export const Vote = mongoose.model('Vote', voteSchema);
