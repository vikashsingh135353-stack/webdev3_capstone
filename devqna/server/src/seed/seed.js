// npm run seed            adds sample data to an empty database
// npm run seed -- --reset deletes all DevQnA data first
import { realpathSync } from 'node:fs';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { config, REPUTATION } from '../config.js';
import { connectDb, disconnectDb } from '../db.js';
import { Answer, Question, ReputationEvent, User, Vote } from '../models/index.js';
import { DEMO_PASSWORD, questions, users } from './data.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export async function seedDatabase({ now = Date.now() } = {}) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, config.bcryptRounds);
  const joined = new Date(now - 40 * DAY);
  const userDocs = users.map((u) => ({
    ...u,
    _id: new mongoose.Types.ObjectId(),
    passwordHash,
    reputation: 0,
    createdAt: joined,
    updatedAt: joined,
  }));
  const byName = new Map(userDocs.map((u) => [u.username, u]));
  const userFor = (name) => {
    const user = byName.get(name);
    if (!user) throw new Error(`Unknown sample user: ${name}`);
    return user;
  };

  const questionDocs = [];
  const answerDocs = [];
  const voteDocs = [];
  const eventDocs = [];

  const award = (user, amount, reason, question, answer, at) => {
    user.reputation += amount;
    eventDocs.push({ user: user._id, amount, reason, question, answer, createdAt: at, updatedAt: at });
  };

  questions.forEach((q) => {
    const author = userFor(q.by);
    const askedAt = now - q.age * DAY;
    const question = {
      _id: new mongoose.Types.ObjectId(),
      title: q.title,
      body: q.body,
      tags: q.tags,
      author: author._id,
      acceptedAnswer: null,
      answerCount: q.answers.length,
      views: q.views,
      closed: Boolean(q.closed),
      createdAt: new Date(askedAt),
      updatedAt: new Date(askedAt),
      lastActivityAt: new Date(askedAt),
    };

    q.answers.forEach((reply) => {
      const replier = userFor(reply.by);
      // Keep every timestamp in the past, even for very recent questions.
      const at = new Date(Math.min(askedAt + reply.after * HOUR, now - 60_000));
      const voters = userDocs.filter((u) => u !== replier).slice(0, reply.votes);
      const answer = {
        _id: new mongoose.Types.ObjectId(),
        question: question._id,
        author: replier._id,
        body: reply.body,
        voteCount: voters.length,
        createdAt: at,
        updatedAt: at,
      };
      answerDocs.push(answer);
      if (at > question.lastActivityAt) question.lastActivityAt = at;

      voters.forEach((voter, index) => {
        const votedAt = new Date(Math.min(at.getTime() + (index + 1) * HOUR, now - 30_000));
        voteDocs.push({ answer: answer._id, user: voter._id, createdAt: votedAt, updatedAt: votedAt });
        award(replier, REPUTATION.upvote, 'upvote', question._id, answer._id, votedAt);
      });

      if (reply.accepted) {
        question.acceptedAnswer = answer._id;
        if (replier !== author) {
          const acceptedAt = new Date(Math.min(at.getTime() + 2 * HOUR, now - 10_000));
          award(replier, REPUTATION.accepted, 'accepted', question._id, answer._id, acceptedAt);
        }
      }
    });
    questionDocs.push(question);
  });

  const raw = { timestamps: false }; // keep the back-dated timestamps above
  await User.insertMany(userDocs, raw);
  await Question.insertMany(questionDocs, raw);
  await Answer.insertMany(answerDocs, raw);
  await Vote.insertMany(voteDocs, raw);
  await ReputationEvent.insertMany(eventDocs, raw);

  return { users: userDocs.length, questions: questionDocs.length, answers: answerDocs.length, votes: voteDocs.length };
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to add demo accounts while NODE_ENV=production.');
  }
  await connectDb();
  const models = Object.values(mongoose.models);
  if (process.argv.includes('--reset')) {
    await Promise.all(models.map((model) => model.deleteMany({})));
  } else if ((await User.estimatedDocumentCount()) > 0) {
    console.log('The database already has users, so nothing was changed.');
    console.log('To delete everything and start again: npm run seed -- --reset');
    return;
  }
  const totals = await seedDatabase();
  console.log(`Added ${totals.users} users, ${totals.questions} questions, ${totals.answers} answers and ${totals.votes} votes.`);
  console.log(`\nDemo accounts (password ${DEMO_PASSWORD}):`);
  console.log('  admin@devqna.test   admin');
  console.log('  mod@devqna.test     moderator');
  console.log('  user@devqna.test    user');
}

// Only run when called directly, so tests can import seedDatabase.
if (process.argv[1] && import.meta.filename === realpathSync(process.argv[1])) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDb();
  }
}
