// Needs a running MongoDB. It uses (and erases) a separate database whose name ends in "_test".
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';

process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.BCRYPT_ROUNDS = '4';
process.env.AUTH_RATE_LIMIT = '1000';
process.env.COOKIE_SECURE = 'false';

const uri = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/devqna_test';
const { createApp } = await import('../src/app.js');
const { connectDb, disconnectDb } = await import('../src/db.js');
const { seedDatabase } = await import('../src/seed/seed.js');
const { DEMO_PASSWORD } = await import('../src/seed/data.js');
const models = await import('../src/models/index.js');
const { User, Question, Answer, Vote, ReputationEvent } = models;

let server;
let base;

async function call(path, { method = 'GET', body, token, cookie } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(cookie && { Cookie: cookie }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return {
    status: res.status,
    data: text ? JSON.parse(text) : null,
    cookie: res.headers.get('set-cookie')?.split(';')[0],
    setCookie: res.headers.get('set-cookie'),
  };
}

const register = async (username) => {
  const res = await call('/auth/register', {
    method: 'POST',
    body: { username, email: `${username}@example.test`, password: 'password123' },
  });
  assert.equal(res.status, 201);
  return { ...res.data.user, token: res.data.accessToken, cookie: res.cookie };
};

const reputation = async (user) => (await User.findById(user.id)).reputation;

async function assertLedgerMatches() {
  const totals = await ReputationEvent.aggregate([{ $group: { _id: '$user', total: { $sum: '$amount' } } }]);
  const byUser = new Map(totals.map((t) => [String(t._id), t.total]));
  for (const user of await User.find()) assert.equal(user.reputation, byUser.get(user.id) || 0, user.username);
}

before(async () => {
  const connection = await connectDb(uri);
  assert.ok(connection.name.endsWith('_test'), 'Tests only run against a database ending in _test');
  await connection.dropDatabase();
  await Promise.all(Object.values(connection.models).map((m) => m.createIndexes()));
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server?.closeAllConnections();
  server?.close();
  await disconnectDb();
});

describe('DevQnA API', () => {
  let asker;
  let helper;
  let voter;
  let question;
  let answer;

  it('registers users, hashes passwords and ignores a requested role', async () => {
    asker = await register('asker');
    helper = await register('helper');
    voter = await register('voter');
    const sneaky = await call('/auth/register', {
      method: 'POST',
      body: { username: 'sneaky', email: 'sneaky@example.test', password: 'password123', role: 'admin' },
    });
    assert.equal(sneaky.data.user.role, 'user');
    const stored = await User.findById(asker.id).select('+passwordHash');
    assert.match(stored.passwordHash, /^\$2[aby]\$/);
    assert.equal(sneaky.data.user.passwordHash, undefined);
  });

  it('rejects weak input, duplicates, wrong passwords and injected objects', async () => {
    const weak = await call('/auth/register', { method: 'POST', body: { username: 'x', email: 'no', password: '1' } });
    assert.equal(weak.status, 400);
    assert.ok(weak.data.fields.password);
    const dup = await call('/auth/register', {
      method: 'POST',
      body: { username: 'asker', email: 'new@example.test', password: 'password123' },
    });
    assert.equal(dup.status, 409);
    const wrong = await call('/auth/login', { method: 'POST', body: { email: 'asker@example.test', password: 'nope-nope' } });
    assert.equal(wrong.status, 401);
    const injected = await call('/auth/login', { method: 'POST', body: { email: { $ne: null }, password: 'password123' } });
    assert.equal(injected.status, 401);
  });

  it('rotates refresh tokens and ends all sessions when an old one is reused', async () => {
    const login = await call('/auth/login', { method: 'POST', body: { email: 'voter@example.test', password: 'password123' } });
    assert.match(login.setCookie, /HttpOnly/i);
    assert.match(login.setCookie, /SameSite=Strict/i);
    const first = await call('/auth/refresh', { method: 'POST', cookie: login.cookie });
    assert.equal(first.status, 200);
    assert.notEqual(first.cookie, login.cookie);
    const replay = await call('/auth/refresh', { method: 'POST', cookie: login.cookie });
    assert.equal(replay.status, 401);
    const afterReplay = await call('/auth/refresh', { method: 'POST', cookie: first.cookie });
    assert.equal(afterReplay.status, 401);
  });

  it('logs out, and treats visitors without a cookie as signed out', async () => {
    const login = await call('/auth/login', { method: 'POST', body: { email: 'voter@example.test', password: 'password123' } });
    assert.equal((await call('/auth/logout', { method: 'POST', cookie: login.cookie })).status, 204);
    assert.equal((await call('/auth/refresh', { method: 'POST', cookie: login.cookie })).status, 401);
    const anonymous = await call('/auth/refresh', { method: 'POST' });
    assert.deepEqual(anonymous.data, { accessToken: null, user: null });
  });

  it('requires a valid access token for protected actions', async () => {
    assert.equal((await call('/questions', { method: 'POST', body: {} })).status, 401);
    assert.equal((await call('/auth/me', { token: 'garbage' })).status, 401);
    assert.equal((await call('/auth/me', { token: asker.token })).data.user.username, 'asker');
  });

  it('creates questions with tags and searches by title and tag', async () => {
    const bad = await call('/questions', { method: 'POST', token: asker.token, body: { title: 'short', body: 'x', tags: [] } });
    assert.equal(bad.status, 400);
    const created = await call('/questions', {
      method: 'POST',
      token: asker.token,
      body: { title: 'How do closures work (really)?', body: 'Please explain closures with an example.', tags: ['JavaScript', 'javascript', 'Closures'] },
    });
    assert.equal(created.status, 201);
    question = created.data.question;
    assert.deepEqual(question.tags, ['javascript', 'closures']);
    assert.equal((await call('/questions?q=CLOSURES+how')).data.total, 1);
    assert.equal((await call('/questions?q=(really)')).data.total, 1);
    assert.equal((await call('/questions?q=.*zzz')).data.total, 0);
    assert.equal((await call('/questions?tag=closures')).data.total, 1);
    assert.equal((await call('/questions?tag=python')).data.total, 0);
    assert.equal((await call('/questions?sort=__proto__&tag=a&tag=b')).status, 200);
  });

  it('lets people answer', async () => {
    const res = await call(`/questions/${question.id}/answers`, {
      method: 'POST',
      token: helper.token,
      body: { body: 'A closure remembers the variables around it.' },
    });
    assert.equal(res.status, 201);
    answer = res.data.answer;
    assert.equal((await Question.findById(question.id)).answerCount, 1);
  });

  it('allows one upvote per user, even when requests arrive together', async () => {
    const results = await Promise.all(
      Array.from({ length: 8 }, () => call(`/answers/${answer.id}/vote`, { method: 'POST', token: voter.token })),
    );
    assert.equal(results.filter((r) => r.status === 201).length, 1);
    assert.equal(results.filter((r) => r.status === 409).length, 7);
    assert.equal(await Vote.countDocuments({ answer: answer.id }), 1);
    assert.equal((await Answer.findById(answer.id)).voteCount, 1);
    assert.equal(await reputation(helper), 5);
    const seen = await call(`/questions/${question.id}`, { token: voter.token });
    assert.equal(seen.data.answers[0].hasVoted, true);
  });

  it('blocks self-votes and reverses points when a vote is removed', async () => {
    assert.equal((await call(`/answers/${answer.id}/vote`, { method: 'POST', token: helper.token })).status, 403);
    assert.equal((await call(`/answers/${answer.id}/vote`, { method: 'DELETE', token: voter.token })).status, 200);
    assert.equal(await reputation(helper), 0);
    assert.equal((await call(`/answers/${answer.id}/vote`, { method: 'DELETE', token: voter.token })).status, 404);
    await call(`/answers/${answer.id}/vote`, { method: 'POST', token: voter.token });
    assert.equal(await reputation(helper), 5);
  });

  it('lets only the question owner accept, and gives +10 once', async () => {
    const path = `/questions/${question.id}/accepted`;
    assert.equal((await call(path, { method: 'PUT', token: helper.token, body: { answerId: answer.id } })).status, 403);
    assert.equal((await call(path, { method: 'PUT', token: asker.token, body: {} })).status, 404);
    await Promise.all(Array.from({ length: 5 }, () => call(path, { method: 'PUT', token: asker.token, body: { answerId: answer.id } })));
    assert.equal(await reputation(helper), 15);
    await call(path, { method: 'PUT', token: asker.token, body: { answerId: null } });
    assert.equal(await reputation(helper), 5);
    await call(path, { method: 'PUT', token: asker.token, body: { answerId: answer.id } });
    assert.equal(await reputation(helper), 15);
  });

  it('moves points when another answer is accepted, with none for your own', async () => {
    const own = await call(`/questions/${question.id}/answers`, { method: 'POST', token: asker.token, body: { body: 'I worked it out myself in the end.' } });
    await call(`/questions/${question.id}/accepted`, { method: 'PUT', token: asker.token, body: { answerId: own.data.answer.id } });
    assert.equal(await reputation(helper), 5);
    assert.equal(await reputation(asker), 0);
    await call(`/questions/${question.id}/accepted`, { method: 'PUT', token: asker.token, body: { answerId: answer.id } });
    assert.equal(await reputation(helper), 15);
    await assertLedgerMatches();
  });

  it('protects moderator and admin routes by role', async () => {
    assert.equal((await call('/mod/overview')).status, 401);
    assert.equal((await call('/mod/overview', { token: voter.token })).status, 403);
    assert.equal((await call(`/mod/answers/${answer.id}`, { method: 'DELETE', token: voter.token })).status, 403);
    await User.updateOne({ _id: voter.id }, { role: 'moderator' });
    assert.equal((await call('/mod/overview', { token: voter.token })).status, 200);
    assert.equal((await call('/admin/users', { token: voter.token })).status, 403);
    await User.updateOne({ _id: asker.id }, { role: 'admin' });
    assert.equal((await call('/admin/users', { token: asker.token })).status, 200);
    const self = await call(`/admin/users/${asker.id}/role`, { method: 'PATCH', token: asker.token, body: { role: 'user' } });
    assert.equal(self.status, 400);
    const demoted = await call(`/admin/users/${voter.id}/role`, { method: 'PATCH', token: asker.token, body: { role: 'user' } });
    assert.equal(demoted.data.user.role, 'user');
    assert.equal((await call('/mod/overview', { token: voter.token })).status, 403);
  });

  it('closes questions and cleans up points when content is deleted', async () => {
    await call(`/mod/questions/${question.id}`, { method: 'PATCH', token: asker.token, body: { closed: true } });
    const blocked = await call(`/questions/${question.id}/answers`, { method: 'POST', token: helper.token, body: { body: 'Another answer after closing.' } });
    assert.equal(blocked.status, 403);
    assert.equal((await call(`/mod/answers/${answer.id}`, { method: 'DELETE', token: asker.token })).status, 204);
    assert.equal(await reputation(helper), 0);
    const updated = await Question.findById(question.id);
    assert.equal(updated.acceptedAnswer, null);
    assert.equal(updated.answerCount, 1);
    assert.equal((await call(`/mod/questions/${question.id}`, { method: 'DELETE', token: asker.token })).status, 204);
    assert.equal(await Answer.countDocuments({ question: question.id }), 0);
    assert.equal(await Vote.countDocuments(), 0);
    await assertLedgerMatches();
    assert.equal((await call(`/questions/${question.id}`)).status, 404);
    assert.equal((await call('/questions/not-an-id')).status, 404);
  });

  it('lists questions unanswered for 3 days and aggregates tag statistics', async () => {
    await Promise.all(Object.values(models).map((m) => m.deleteMany({})));
    await seedDatabase();
    await assertLedgerMatches();

    const cutoff = Date.now() - 3 * 24 * 60 * 60 * 1000;
    const stale = (await call('/questions/stale?limit=50')).data;
    const expected = await Question.countDocuments({ answerCount: 0, closed: false, createdAt: { $lte: new Date(cutoff) } });
    assert.ok(expected > 0);
    assert.equal(stale.total, expected);
    const times = stale.items.map((q) => Date.parse(q.createdAt));
    assert.ok(times.every((t) => t <= cutoff));
    assert.deepEqual(times, [...times].sort((a, b) => a - b));

    const { data } = await call('/stats/tags');
    assert.equal(data.summary.stale, expected);
    assert.equal(data.summary.questions, await Question.countDocuments());
    for (const row of data.tags) {
      const docs = await Question.find({ tags: row.tag });
      assert.equal(row.questions, docs.length, row.tag);
      assert.equal(row.answers, docs.reduce((n, q) => n + q.answerCount, 0), row.tag);
      assert.equal(row.unanswered, docs.filter((q) => q.answerCount === 0).length, row.tag);
      const votes = await Answer.find({ question: { $in: docs.map((q) => q._id) } });
      assert.equal(row.votes, votes.reduce((n, a) => n + a.voteCount, 0), row.tag);
    }
    assert.ok(data.links.every((l) => l.a < l.b));
    const helpers = (await call('/stats/tags/javascript/helpers')).data.helpers;
    assert.ok(helpers.length > 0 && helpers[0].votes >= helpers.at(-1).votes);

    const login = await call('/auth/login', { method: 'POST', body: { email: 'user@devqna.test', password: DEMO_PASSWORD } });
    assert.equal(login.status, 200);
    const profile = await call(`/users/${login.data.user.id}`);
    assert.equal(profile.status, 200);
    assert.equal(profile.data.user.email, undefined);
    assert.equal((await call('/users/leaderboard')).data.users.length, 5);
  });
});
