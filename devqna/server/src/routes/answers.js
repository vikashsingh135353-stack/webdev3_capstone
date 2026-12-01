import { Router } from 'express';
import { REPUTATION } from '../config.js';
import { Answer, Vote } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { changeReputation } from '../services/reputation.js';
import { HttpError } from '../utils/http.js';
import { requireId } from '../utils/validate.js';

const router = Router();

async function findAnswer(id) {
  const answer = await Answer.findById(requireId(id, 'answer'));
  if (!answer) throw new HttpError(404, 'That answer does not exist.');
  return answer;
}

async function applyVote(answer, direction) {
  const updated = await Answer.findByIdAndUpdate(
    answer._id,
    { $inc: { voteCount: direction } },
    { returnDocument: 'after', timestamps: false },
  );
  await changeReputation({
    user: answer.author,
    amount: direction * REPUTATION.upvote,
    reason: direction > 0 ? 'upvote' : 'upvote_removed',
    question: answer.question,
    answer: answer._id,
  });
  return updated?.voteCount ?? 0;
}

router.post('/:id/vote', requireAuth, async (req, res) => {
  const answer = await findAnswer(req.params.id);
  if (answer.author.equals(req.user._id)) throw new HttpError(403, 'You cannot upvote your own answer.');
  try {
    await Vote.create({ answer: answer._id, user: req.user._id });
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'You already upvoted this answer.');
    throw error;
  }
  res.status(201).json({ voteCount: await applyVote(answer, 1), hasVoted: true });
});

router.delete('/:id/vote', requireAuth, async (req, res) => {
  const answer = await findAnswer(req.params.id);
  const removed = await Vote.findOneAndDelete({ answer: answer._id, user: req.user._id });
  if (!removed) throw new HttpError(404, 'You have not upvoted this answer.');
  res.json({ voteCount: await applyVote(answer, -1), hasVoted: false });
});

export default router;
