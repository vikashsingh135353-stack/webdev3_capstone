import { Router } from 'express';
import { REPUTATION, STALE_DAYS } from '../config.js';
import { Answer, Question, Vote } from '../models/index.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { changeReputation } from '../services/reputation.js';
import { AUTHOR_FIELDS, presentAnswer, presentQuestion } from '../services/present.js';
import { HttpError } from '../utils/http.js';
import { escapeRegex, parseAnswer, parseQuestion, requireId, str } from '../utils/validate.js';

const router = Router();
const DAY = 24 * 60 * 60 * 1000;
const SORTS = {
  newest: { createdAt: -1 },
  active: { lastActivityAt: -1 },
  views: { views: -1, createdAt: -1 },
  oldest: { createdAt: 1 },
};

async function paginate(filter, sort, query) {
  const page = Math.min(Math.max(parseInt(str(query.page), 10) || 1, 1), 10000);
  const limit = Math.min(Math.max(parseInt(str(query.limit), 10) || 10, 1), 50);
  const [items, total] = await Promise.all([
    Question.find(filter)
      .sort({ ...sort, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('author', AUTHOR_FIELDS)
      .lean(),
    Question.countDocuments(filter),
  ]);
  return { items: items.map((q) => presentQuestion(q)), total, page, pages: Math.max(Math.ceil(total / limit), 1) };
}

/** List and search: ?q=title words &tag=react &filter=unanswered|accepted &sort=newest|active|views */
router.get('/', async (req, res) => {
  const filter = {};
  const q = str(req.query.q).slice(0, 100);
  const tag = str(req.query.tag).toLowerCase();
  // Every word must appear in the title, in any order.
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length) filter.$and = words.map((word) => ({ title: { $regex: escapeRegex(word), $options: 'i' } }));
  if (tag) filter.tags = tag;
  if (req.query.filter === 'unanswered') filter.answerCount = 0;
  if (req.query.filter === 'accepted') filter.acceptedAnswer = { $ne: null };
  const sort = Object.hasOwn(SORTS, str(req.query.sort)) ? SORTS[str(req.query.sort)] : SORTS.newest;
  res.json(await paginate(filter, sort, req.query));
});

/** Open questions with no answer after 3 days, longest wait first. Must stay above "/:id". */
router.get('/stale', async (req, res) => {
  const filter = {
    answerCount: 0,
    closed: false,
    createdAt: { $lte: new Date(Date.now() - STALE_DAYS * DAY) },
  };
  const tag = str(req.query.tag).toLowerCase();
  if (tag) filter.tags = tag;
  res.json({ ...(await paginate(filter, SORTS.oldest, req.query)), days: STALE_DAYS });
});

router.post('/', requireAuth, async (req, res) => {
  const question = await Question.create({ ...parseQuestion(req.body), author: req.user._id });
  await question.populate('author', AUTHOR_FIELDS);
  res.status(201).json({ question: presentQuestion(question, { full: true }) });
});

router.get('/:id', optionalAuth, async (req, res) => {
  const id = requireId(req.params.id, 'question');
  const question = await Question.findByIdAndUpdate(
    id,
    { $inc: { views: 1 } },
    { returnDocument: 'after', timestamps: false },
  )
    .populate('author', AUTHOR_FIELDS)
    .lean();
  if (!question) throw new HttpError(404, 'That question does not exist.');

  const answers = await Answer.find({ question: id }).populate('author', AUTHOR_FIELDS).lean();
  const votes = req.user
    ? await Vote.find({ user: req.user._id, answer: { $in: answers.map((a) => a._id) } }).lean()
    : [];
  const context = {
    acceptedId: question.acceptedAnswer,
    votedIds: new Set(votes.map((v) => String(v.answer))),
  };
  const sorted = answers
    .map((a) => presentAnswer(a, context))
    .sort((a, b) => b.accepted - a.accepted || b.voteCount - a.voteCount || a.createdAt - b.createdAt);

  res.json({ question: presentQuestion(question, { full: true }), answers: sorted });
});

router.post('/:id/answers', requireAuth, async (req, res) => {
  const id = requireId(req.params.id, 'question');
  const data = parseAnswer(req.body);
  const question = await Question.findOneAndUpdate(
    { _id: id, closed: false },
    { $inc: { answerCount: 1 }, lastActivityAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!question) {
    if (await Question.exists({ _id: id })) throw new HttpError(403, 'This question is closed to new answers.');
    throw new HttpError(404, 'That question does not exist.');
  }
  let answer;
  try {
    answer = await Answer.create({ ...data, question: id, author: req.user._id });
  } catch (error) {
    await Question.updateOne({ _id: id }, { $inc: { answerCount: -1 } });
    throw error;
  }
  await answer.populate('author', AUTHOR_FIELDS);
  res.status(201).json({ answer: presentAnswer(answer) });
});

/** Only the question owner may accept. Send { answerId: null } to remove the mark. */
router.put('/:id/accepted', requireAuth, async (req, res) => {
  const id = requireId(req.params.id, 'question');
  const question = await Question.findById(id);
  if (!question) throw new HttpError(404, 'That question does not exist.');
  if (!question.author.equals(req.user._id)) {
    throw new HttpError(403, 'Only the person who asked can accept an answer.');
  }

  let next = null;
  if (req.body?.answerId !== null) {
    const answerId = requireId(req.body?.answerId, 'answer');
    next = await Answer.findOne({ _id: answerId, question: id });
    if (!next) throw new HttpError(404, 'That answer does not belong to this question.');
  }

  // Swap atomically and read the previous value, so points move exactly once.
  const before = await Question.findOneAndUpdate(
    { _id: id },
    { acceptedAnswer: next?._id ?? null, lastActivityAt: new Date() },
    { returnDocument: 'before' },
  );
  const changed = String(before.acceptedAnswer) !== String(next?._id ?? null);

  if (changed) {
    const previous = before.acceptedAnswer && (await Answer.findById(before.acceptedAnswer));
    // No points for accepting your own answer.
    if (previous && !previous.author.equals(req.user._id)) {
      await changeReputation({
        user: previous.author,
        amount: -REPUTATION.accepted,
        reason: 'accept_removed',
        question: id,
        answer: previous._id,
      });
    }
    if (next && !next.author.equals(req.user._id)) {
      await changeReputation({
        user: next.author,
        amount: REPUTATION.accepted,
        reason: 'accepted',
        question: id,
        answer: next._id,
      });
    }
  }
  res.json({ acceptedAnswer: next ? next.id : null });
});

export default router;
