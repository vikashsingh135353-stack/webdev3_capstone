import { Router } from 'express';
import { Answer, Question, ReputationEvent, User } from '../models/index.js';
import { AUTHOR_FIELDS, presentQuestion } from '../services/present.js';
import { HttpError } from '../utils/http.js';
import { requireId } from '../utils/validate.js';

const router = Router();

router.get('/leaderboard', async (req, res) => {
  const users = await User.find().sort({ reputation: -1, createdAt: 1 }).limit(5);
  res.json({ users: users.map((u) => u.toPublic()) });
});

router.get('/:id', async (req, res) => {
  const user = await User.findById(requireId(req.params.id, 'user'));
  if (!user) throw new HttpError(404, 'That user does not exist.');

  const [questions, answers, history, questionCount, answerCount] = await Promise.all([
    Question.find({ author: user._id }).sort({ createdAt: -1 }).limit(10).populate('author', AUTHOR_FIELDS).lean(),
    Answer.find({ author: user._id }).sort({ createdAt: -1 }).limit(10).populate('question', 'title acceptedAnswer').lean(),
    ReputationEvent.find({ user: user._id }).sort({ createdAt: -1, _id: -1 }).limit(15).populate('question', 'title').lean(),
    Question.countDocuments({ author: user._id }),
    Answer.countDocuments({ author: user._id }),
  ]);

  res.json({
    user: user.toPublic(),
    counts: { questions: questionCount, answers: answerCount },
    questions: questions.map((q) => presentQuestion(q)),
    answers: answers
      .filter((a) => a.question)
      .map((a) => ({
        id: String(a._id),
        questionId: String(a.question._id),
        title: a.question.title,
        voteCount: a.voteCount,
        accepted: String(a.question.acceptedAnswer) === String(a._id),
        createdAt: a.createdAt,
      })),
    history: history.map((e) => ({
      id: String(e._id),
      amount: e.amount,
      reason: e.reason,
      questionId: e.question ? String(e.question._id) : null,
      title: e.question?.title ?? 'Deleted question',
      createdAt: e.createdAt,
    })),
  });
});

export default router;
