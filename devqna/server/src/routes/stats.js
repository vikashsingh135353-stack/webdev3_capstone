import { Router } from 'express';
import { STALE_DAYS } from '../config.js';
import { Answer, Question, User } from '../models/index.js';
import { str } from '../utils/validate.js';

const router = Router();
const DAY = 24 * 60 * 60 * 1000;
const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } });

/** Everything the stats page and the 3D views need, computed with aggregation pipelines. */
router.get('/tags', async (req, res) => {
  const staleBefore = new Date(Date.now() - STALE_DAYS * DAY);
  const isUnanswered = { $eq: ['$answerCount', 0] };
  const isAccepted = { $ne: [{ $ifNull: ['$acceptedAnswer', null] }, null] };
  const isStale = {
    $and: [isUnanswered, { $eq: ['$closed', false] }, { $lte: ['$createdAt', staleBefore] }],
  };

  const [tags, links, [totals], answers, members] = await Promise.all([
    Question.aggregate([
      {
        $lookup: {
          from: Answer.collection.name,
          localField: '_id',
          foreignField: 'question',
          pipeline: [{ $project: { _id: 0, voteCount: 1, createdAt: 1 } }],
          as: 'replies',
        },
      },
      {
        $set: {
          votes: { $sum: '$replies.voteCount' },
          // $subtract on two dates gives milliseconds; $avg later skips the nulls.
          firstReplyMs: { $subtract: [{ $min: '$replies.createdAt' }, '$createdAt'] },
        },
      },
      { $unwind: '$tags' },
      {
        $group: {
          _id: '$tags',
          questions: { $sum: 1 },
          answered: count({ $gt: ['$answerCount', 0] }),
          accepted: count(isAccepted),
          stale: count(isStale),
          answers: { $sum: '$answerCount' },
          views: { $sum: '$views' },
          votes: { $sum: '$votes' },
          firstReplyMs: { $avg: '$firstReplyMs' },
        },
      },
      {
        $project: {
          _id: 0,
          tag: '$_id',
          questions: 1,
          answered: 1,
          unanswered: { $subtract: ['$questions', '$answered'] },
          accepted: 1,
          stale: 1,
          answers: 1,
          views: 1,
          votes: 1,
          answerRate: { $round: [{ $multiply: [{ $divide: ['$answered', '$questions'] }, 100] }, 0] },
          hoursToFirstAnswer: { $round: [{ $divide: ['$firstReplyMs', 3600000] }, 1] },
        },
      },
      { $sort: { questions: -1, tag: 1 } },
      { $limit: 60 },
    ]),
    // Which tags appear together, used for the lines in the 3D tag map.
    Question.aggregate([
      { $project: { a: '$tags', b: '$tags' } },
      { $unwind: '$a' },
      { $unwind: '$b' },
      { $match: { $expr: { $lt: ['$a', '$b'] } } },
      { $group: { _id: { a: '$a', b: '$b' }, count: { $sum: 1 } } },
      { $sort: { count: -1, '_id.a': 1, '_id.b': 1 } },
      { $limit: 80 },
      { $project: { _id: 0, a: '$_id.a', b: '$_id.b', count: 1 } },
    ]),
    Question.aggregate([
      {
        $group: {
          _id: null,
          questions: { $sum: 1 },
          answered: count({ $gt: ['$answerCount', 0] }),
          accepted: count(isAccepted),
          stale: count(isStale),
        },
      },
      { $project: { _id: 0 } },
    ]),
    Answer.countDocuments(),
    User.countDocuments(),
  ]);

  res.json({
    summary: { questions: 0, answered: 0, accepted: 0, stale: 0, ...totals, answers, members },
    tags,
    links,
    staleDays: STALE_DAYS,
  });
});

/** The people whose answers collected the most upvotes in one tag. */
router.get('/tags/:tag/helpers', async (req, res) => {
  const helpers = await Question.aggregate([
    { $match: { tags: str(req.params.tag).toLowerCase() } },
    { $lookup: { from: Answer.collection.name, localField: '_id', foreignField: 'question', as: 'reply' } },
    { $unwind: '$reply' },
    {
      $group: {
        _id: '$reply.author',
        answers: { $sum: 1 },
        votes: { $sum: '$reply.voteCount' },
        accepted: count({ $eq: ['$reply._id', '$acceptedAnswer'] }),
      },
    },
    { $sort: { votes: -1, accepted: -1, answers: -1, _id: 1 } },
    { $limit: 5 },
    { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    {
      $project: {
        _id: 0,
        id: { $toString: '$user._id' },
        name: '$user.name',
        username: '$user.username',
        answers: 1,
        votes: 1,
        accepted: 1,
      },
    },
  ]);
  res.json({ helpers });
});

export default router;
