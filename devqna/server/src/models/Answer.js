import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const answerSchema = new mongoose.Schema(
  {
    question: { type: ObjectId, ref: 'Question', required: true, index: true },
    author: { type: ObjectId, ref: 'User', required: true, index: true },
    body: { type: String, required: true },
    voteCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Answer = mongoose.model('Answer', answerSchema);
