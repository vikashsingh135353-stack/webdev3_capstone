import { Link, useParams } from 'react-router-dom';
import { Avatar, ErrorNote, Loading, QuestionRow } from '../components/Shared.jsx';
import { CheckIcon } from '../components/Icons.jsx';
import { useApi } from '../lib/useApi.js';
import { plural, timeAgo } from '../lib/format.js';

const REASONS = {
  upvote: 'Answer upvoted',
  upvote_removed: 'Upvote removed',
  accepted: 'Answer accepted',
  accept_removed: 'Accepted mark removed',
  answer_deleted: 'Answer deleted',
};

export default function Profile() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/users/${id}`);
  if (loading) return <Loading />;
  if (error) return <ErrorNote error={error} onRetry={reload} />;
  const { user, counts, questions, answers, history } = data;

  return (
    <>
      <title>{`${user.name} | DevQnA`}</title>
      <section className="profile">
        <Avatar name={user.name} size={84} />
        <div>
          <h1>{user.name}</h1>
          <p className="muted">
            @{user.username}
            {user.role !== 'user' && <span className="role">{user.role}</span>}
            , joined {timeAgo(user.createdAt)}
          </p>
          {user.bio && <p>{user.bio}</p>}
        </div>
        <p className="profile__rep">
          <strong>{user.reputation}</strong>
          reputation
        </p>
      </section>

      <div className="columns">
        <div className="stack">
          <section>
            <h2>{plural(counts.answers, 'answer')}</h2>
            {answers.length === 0 && <p className="muted">No answers yet.</p>}
            <ul className="list list--cards">
              {answers.map((a) => (
                <li key={a.id}>
                  <Link to={`/questions/${a.questionId}`}>{a.title}</Link>
                  <small>
                    {a.accepted && <span className="accepted-flag"><CheckIcon size={13} />Accepted</span>}
                    {plural(a.voteCount, 'vote')}, {timeAgo(a.createdAt)}
                  </small>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2>{plural(counts.questions, 'question')}</h2>
            {questions.length === 0 && <p className="muted">No questions yet.</p>}
            <div className="qlist">{questions.map((q) => <QuestionRow key={q.id} question={q} />)}</div>
          </section>
        </div>
        <aside className="sidebar">
          <section className="panel">
            <h2>Recent points</h2>
            {history.length === 0 && <p className="muted">Points arrive when answers are upvoted or accepted.</p>}
            <ul className="ledger">
              {history.map((e) => (
                <li key={e.id}>
                  <b className={e.amount > 0 ? 'up' : 'down'}>{e.amount > 0 ? `+${e.amount}` : e.amount}</b>
                  <div>
                    {REASONS[e.reason]}
                    <small><Link to={`/questions/${e.questionId}`}>{e.title}</Link></small>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
