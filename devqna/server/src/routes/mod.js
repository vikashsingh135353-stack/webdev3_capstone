import { Router } from 'express';
import { Answer, Question } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { deleteAnswer, deleteQuestion } from '../services/content.js';
import { AUTHOR_FIELDS, presentAnswer, presentQuestion } from '../services/present.js';
import { HttpError } from '../utils/http.js';
import { requireId } from '../utils/validate.js';

const router = Router();
// RBAC: every route in this file is limited to moderators and admins.
router.use(requireAuth, requireRole('moderator', 'admin'));

router.get('/overview', async (req, res) => {
  const [questions, answers] = await Promise.all([
    Question.find().sort({ createdAt: -1 }).limit(50).populate('author', AUTHOR_FIELDS).lean(),
    Answer.find().sort({ createdAt: -1 }).limit(50).populate('author', AUTHOR_FIELDS).populate('question', 'title').lean(),
  ]);
  res.json({
    questions: questions.map((q) => presentQuestion(q)),
    answers: answers.map((a) => ({
      ...presentAnswer({ ...a, question: a.question?._id }),
      questionTitle: a.question?.title ?? 'Deleted question',
    })),
  });
});

router.patch('/questions/:id', async (req, res) => {
  if (typeof req.body?.closed !== 'boolean') throw new HttpError(400, 'Send "closed" as true or false.');
  const question = await Question.findByIdAndUpdate(
    requireId(req.params.id, 'question'),
    { closed: req.body.closed },
    { returnDocument: 'after' },
  );
  if (!question) throw new HttpError(404, 'That question does not exist.');
  res.json({ closed: question.closed });
});

router.delete('/questions/:id', async (req, res) => {
  if (!(await deleteQuestion(requireId(req.params.id, 'question')))) {
    throw new HttpError(404, 'That question does not exist.');
  }
  res.status(204).end();
});

router.delete('/answers/:id', async (req, res) => {
  if (!(await deleteAnswer(requireId(req.params.id, 'answer')))) {
    throw new HttpError(404, 'That answer does not exist.');
  }
  res.status(204).end();
});

export default router;
