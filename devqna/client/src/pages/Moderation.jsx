import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { ConfirmButton, Empty, ErrorNote, Loading } from '../components/Shared.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../lib/useApi.js';
import { plural, timeAgo } from '../lib/format.js';

function useAction(reload) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return [
    busy,
    async (path, options, message) => {
      setBusy(true);
      try {
        await api(path, options);
        toast(message);
      } catch (error) {
        toast(error.message, 'error');
      } finally {
        reload();
        setBusy(false);
      }
    },
  ];
}

function Content({ tab }) {
  const { data, error, reload } = useApi('/mod/overview');
  const [busy, act] = useAction(reload);
  if (error) return <ErrorNote error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const rows = data[tab];
  if (!rows.length) return <Empty title={`No ${tab} to review`} />;

  return (
    <ul className="modlist">
      {tab === 'questions' &&
        rows.map((q) => (
          <li key={q.id}>
            <div>
              <Link to={`/questions/${q.id}`}>{q.title}</Link>
              {q.closed && <span className="badge">Closed</span>}
              <small>{q.author.name}, {timeAgo(q.createdAt)}, {plural(q.answerCount, 'answer')}</small>
            </div>
            <div className="actions">
              <button className="btn btn--small" disabled={busy} onClick={() => act(`/mod/questions/${q.id}`, { method: 'PATCH', body: { closed: !q.closed } }, q.closed ? 'Question reopened' : 'Question closed')}>
                {q.closed ? 'Reopen' : 'Close'}
              </button>
              <ConfirmButton disabled={busy} confirmLabel="Confirm delete" onConfirm={() => act(`/mod/questions/${q.id}`, { method: 'DELETE' }, 'Question deleted')}>Delete</ConfirmButton>
            </div>
          </li>
        ))}
      {tab === 'answers' &&
        rows.map((a) => (
          <li key={a.id}>
            <div>
              <Link to={`/questions/${a.question}`}>{a.questionTitle}</Link>
              <p className="clamp">{a.body.replace(/```\w*|`|\*\*/g, '')}</p>
              <small>{a.author.name}, {timeAgo(a.createdAt)}, {plural(a.voteCount, 'vote')}</small>
            </div>
            <div className="actions">
              <ConfirmButton disabled={busy} confirmLabel="Confirm delete" onConfirm={() => act(`/mod/answers/${a.id}`, { method: 'DELETE' }, 'Answer deleted')}>Delete</ConfirmButton>
            </div>
          </li>
        ))}
    </ul>
  );
}

function Users() {
  const { user: me } = useAuth();
  const { data, error, reload } = useApi('/admin/users');
  const [busy, act] = useAction(reload);
  if (error) return <ErrorNote error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  return (
    <ul className="modlist">
      {data.users.map((u) => (
        <li key={u.id}>
          <div>
            <Link to={`/users/${u.id}`}>{u.name}</Link>
            <small>{u.email}, {u.reputation} reputation</small>
          </div>
          <label className="sort">
            <span className="sr-only">Role for {u.name}</span>
            <select value={u.role} disabled={busy || u.id === me.id} onChange={(e) => act(`/admin/users/${u.id}/role`, { method: 'PATCH', body: { role: e.target.value } }, `${u.name} is now ${e.target.value}`)}>
              <option value="user">User</option>
              <option value="moderator">Moderator</option>
              <option value="admin">Admin</option>
            </select>
          </label>
        </li>
      ))}
    </ul>
  );
}

export default function Moderation() {
  const { user } = useAuth();
  const [tab, setTab] = useState('questions');
  const tabs = ['questions', 'answers', ...(user.role === 'admin' ? ['users'] : [])];

  return (
    <div className="reading reading--wide">
      <title>Moderation | DevQnA</title>
      <div className="page-head">
        <h1>Moderation</h1>
        <p>{user.role === 'admin' ? 'Review recent posts and manage who can moderate.' : 'Review recent posts. Close off-topic questions or delete harmful content.'}</p>
      </div>
      <div className="segmented" role="group" aria-label="What to manage">
        {tabs.map((name) => (
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name[0].toUpperCase() + name.slice(1)}</button>
        ))}
      </div>
      {tab === 'users' ? <Users /> : <Content tab={tab} />}
    </div>
  );
}
