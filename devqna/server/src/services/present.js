export const AUTHOR_FIELDS = 'username name role reputation';

export const presentAuthor = (author) =>
  author
    ? {
        id: String(author._id),
        username: author.username,
        name: author.name,
        role: author.role,
        reputation: author.reputation,
      }
    : { id: null, username: 'deleted', name: 'Deleted user', role: 'user', reputation: 0 };

const excerpt = (body) => {
  const text = body.replace(/```[\s\S]*?```/g, ' ').replace(/`/g, '').replace(/\s+/g, ' ').trim();
  return text.length > 170 ? `${text.slice(0, 167).trimEnd()}...` : text;
};

export const presentQuestion = (q, { full = false } = {}) => ({
  id: String(q._id),
  title: q.title,
  ...(full ? { body: q.body } : { excerpt: excerpt(q.body) }),
  tags: q.tags,
  author: presentAuthor(q.author),
  acceptedAnswer: q.acceptedAnswer ? String(q.acceptedAnswer) : null,
  answerCount: q.answerCount,
  views: q.views,
  closed: q.closed,
  createdAt: q.createdAt,
});

export const presentAnswer = (a, { acceptedId, votedIds } = {}) => ({
  id: String(a._id),
  question: String(a.question),
  body: a.body,
  author: presentAuthor(a.author),
  voteCount: a.voteCount,
  accepted: String(a._id) === String(acceptedId),
  hasVoted: Boolean(votedIds?.has(String(a._id))),
  createdAt: a.createdAt,
});
