import mongoose from 'mongoose';
import { ReputationEvent, User } from '../models/index.js';

/**
 * Records a change and applies it. Changes are only ever added (a removal is a negative
 * event), so the total stays correct whatever order concurrent requests finish in.
 */
export async function changeReputation({ user, amount, reason, question, answer }) {
  if (!amount) return;
  await ReputationEvent.create({ user, amount, reason, question, answer });
  await User.updateOne({ _id: user }, { $inc: { reputation: amount } });
}

/** Cancels every point that was earned through one answer. */
export async function reverseAnswerReputation(answer) {
  const totals = await ReputationEvent.aggregate([
    { $match: { answer: new mongoose.Types.ObjectId(String(answer._id)) } },
    { $group: { _id: '$user', total: { $sum: '$amount' } } },
  ]);
  for (const { _id, total } of totals) {
    await changeReputation({
      user: _id,
      amount: -total,
      reason: 'answer_deleted',
      question: answer.question,
      answer: answer._id,
    });
  }
}
