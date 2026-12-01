import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckIcon } from './Icons.jsx';
import { plural, timeAgo } from '../lib/format.js';

export const TagLink = ({ tag }) => (
  <Link className="tag" to={`/?tag=${encodeURIComponent(tag)}`}>{tag}</Link>
);

export function Avatar({ name, size = 32 }) {
  // A stable colour per person.
  const hue = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0) * 7, 0) % 360;
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <span className="avatar" style={{ '--hue': hue, '--size': `${size}px` }} aria-hidden="true">{initials}</span>
  );
}

export function Byline({ author, date, verb }) {
  return (
    <div className="byline">
      <Avatar name={author.name} size={28} />
      <span>
        {author.id ? <Link to={`/users/${author.id}`}>{author.name}</Link> : author.name}
        {author.id && <span className="rep" title="Reputation points">{author.reputation}</span>}
        {author.role !== 'user' && <span className="role">{author.role}</span>}
        <span className="byline__time"> {verb} <time dateTime={date}>{timeAgo(date)}</time></span>
      </span>
    </div>
  );
}

/** The answer count, shaped like a speech bubble. Colour and border show the state. */
export function AnswerBubble({ count, accepted }) {
  const state = accepted ? 'accepted' : count ? 'answered' : 'waiting';
  return (
    <div className={`bubble bubble--${state}`} title={accepted ? 'Has an accepted answer' : undefined}>
      <strong>{count}</strong>
      <span>{count === 1 ? 'answer' : 'answers'}</span>
      {accepted && <i className="bubble__tick"><CheckIcon size={13} /><span className="sr-only">accepted</span></i>}
    </div>
  );
}

export function QuestionRow({ question, extra }) {
  return (
    <article className="qrow">
      <AnswerBubble count={question.answerCount} accepted={Boolean(question.acceptedAnswer)} />
      <div className="qrow__main">
        <h3>
          <Link to={`/questions/${question.id}`}>{question.title}</Link>
          {question.closed && <span className="badge">Closed</span>}
        </h3>
        <p className="qrow__excerpt">{question.excerpt}</p>
        <div className="qrow__meta">
          <div className="tags">{question.tags.map((t) => <TagLink key={t} tag={t} />)}</div>
          <Byline author={question.author} date={question.createdAt} verb="asked" />
        </div>
        <p className="qrow__extra">{extra ?? plural(question.views, 'view')}</p>
      </div>
    </article>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pages">
      <button className="btn btn--quiet" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn btn--quiet" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

export function Loading({ rows = 3 }) {
  return (
    <div className="loading" role="status">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton" />)}
    </div>
  );
}

export function ErrorNote({ error, onRetry }) {
  return (
    <div className="note note--error" role="alert">
      <p>{error.message}</p>
      {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export const Empty = ({ title, children }) => (
  <div className="note">
    <h3>{title}</h3>
    {children}
  </div>
);

/** A destructive button that needs a second click to confirm. */
export function ConfirmButton({ children, confirmLabel, onConfirm, disabled }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      className={`btn btn--small ${armed ? 'btn--danger' : 'btn--quiet'}`}
      disabled={disabled}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
    >
      {armed ? confirmLabel : children}
    </button>
  );
}
