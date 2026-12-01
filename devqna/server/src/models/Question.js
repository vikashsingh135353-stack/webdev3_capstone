import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const questionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    tags: { type: [String], required: true },
    author: { type: ObjectId, ref: 'User', required: true, index: true },
    acceptedAnswer: { type: ObjectId, ref: 'Answer', default: null },
    answerCount: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    closed: { type: Boolean, default: false },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

questionSchema.index({ createdAt: -1 });
questionSchema.index({ tags: 1, createdAt: -1 });
questionSchema.index({ answerCount: 1, createdAt: 1 }); // the "unanswered for 3 days" query

export const Question = mongoose.model('Question', questionSchema);
