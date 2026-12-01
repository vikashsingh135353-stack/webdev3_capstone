import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// An append-only ledger. A user's reputation always equals the sum of their events.
const reputationEventSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    reason: {
      type: String,
      enum: ['upvote', 'upvote_removed', 'accepted', 'accept_removed', 'answer_deleted'],
      required: true,
    },
    question: { type: ObjectId, ref: 'Question', required: true },
    answer: { type: ObjectId, ref: 'Answer', required: true, index: true },
  },
  { timestamps: true },
);

reputationEventSchema.index({ user: 1, createdAt: -1 });

export const ReputationEvent = mongoose.model('ReputationEvent', reputationEventSchema);
