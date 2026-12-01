import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import Editor from '../components/Editor.jsx';
import Markdown from '../components/Markdown.jsx';
import { Byline, ConfirmButton, Empty, ErrorNote, Loading, TagLink } from '../components/Shared.jsx';
import { CheckIcon, UpIcon } from '../components/Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../lib/useApi.js';
import { plural, timeAgo } from '../lib/format.js';

// Updates the points shown next to a person without reloading the page.
const bump = (data, userId, amount) => {
  const change = (item) =>
    item.author.id === userId ? { ...item, author: { ...item.author, reputation: item.author.reputation + amount } } : item;
  return { question: change(data.question), answers: data.answers.map(change) };
};

function Answer({ answer, isOwner, busy, onVote, onAccept, onDelete }) {
  const { user, isModerator } = useAuth();
  const own = user?.id === answer.author.id;
  const voteHint = own ? 'You cannot upvote your own answer' : answer.hasVoted ? 'Remove your upvote' : 'Upvote this answer';

  return (
    <article className={`answer ${answer.accepted ? 'answer--accepted' : ''}`} id={`answer-${answer.id}`}>
      <div className="vote">
        <button className="vote__btn" aria-pressed={answer.hasVoted} aria-label={voteHint} title={voteHint} disabled={own || busy} onClick={() => onVote(answer)}>
          <UpIcon />
        </button>
        <strong aria-live="polite">{answer.voteCount}</strong>
        <span>{answer.voteCount === 1 ? 'vote' : 'votes'}</span>
      </div>
      <div className="answer__body">
        {answer.accepted && <p className="accepted-flag"><CheckIcon size={16} />Accepted by the asker</p>}
        <Markdown>{answer.body}</Markdown>
        <div className="answer__foot">
          <div className="actions">
            {isOwner && (
              <button className={`btn btn--small ${answer.accepted ? 'btn--quiet' : 'btn--accept'}`} disabled={busy} onClick={() => onAccept(answer)}>
                {answer.accepted ? 'Remove accepted mark' : 'Accept answer'}
              </button>
            )}
            {isModerator && <ConfirmButton disabled={busy} confirmLabel="Confirm delete" onConfirm={() => onDelete(answer)}>Delete answer</ConfirmButton>}
          </div>
          <Byline author={answer.author} date={answer.createdAt} verb="answered" />
        </div>
      </div>
    </article>
  );
}

function AnswerForm({ questionId, onPosted }) {
  const toast = useToast();
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { answer } = await api(`/questions/${questionId}/answers`, { method: 'POST', body: { body } });
      setBody('');
      onPosted(answer);
      toast('Answer posted');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="answer-form" onSubmit={submit}>
      <h2><label htmlFor="answer">Your answer</label></h2>
      <Editor id="answer" value={body} onChange={setBody} rows={7} error={error} placeholder="Explain the fix and why it works. A short code example helps a lot." />
      <button className="btn btn--primary" disabled={busy}>{busy ? 'Posting' : 'Post answer'}</button>
    </form>
  );
}

export default function QuestionPage() {
  const { id } = useParams();
  const { data, error, loading, reload, setData } = useApi(`/questions/${id}`);
  const { user, isModerator } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading rows={4} />;
  if (error) {
    return error.status === 404 ? (
      <Empty title="That question does not exist">
        <p>It may have been removed by a moderator.</p>
        <Link className="btn btn--primary" to="/">Browse questions</Link>
      </Empty>
    ) : (
      <ErrorNote error={error} onRetry={reload} />
    );
  }

  const { question, answers } = data;
  const isOwner = user?.id === question.author.id;

  async function run(task) {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      toast(e.message, 'error');
      if ([404, 409].includes(e.status)) reload();
    } finally {
      setBusy(false);
    }
  }

  const vote = (answer) => {
    if (!user) return navigate('/login', { state: { from: `/questions/${id}` } });
    return run(async () => {
      const result = await api(`/answers/${answer.id}/vote`, { method: answer.hasVoted ? 'DELETE' : 'POST' });
      setData((d) =>
        bump(
          { ...d, answers: d.answers.map((a) => (a.id === answer.id ? { ...a, ...result } : a)) },
          answer.author.id,
          result.hasVoted ? 5 : -5,
        ),
      );
    });
  };

  const accept = (answer) =>
    run(async () => {
      const { acceptedAnswer } = await api(`/questions/${id}/accepted`, {
        method: 'PUT',
        body: { answerId: answer.accepted ? null : answer.id },
      });
      setData((d) => {
        let next = {
          question: { ...d.question, acceptedAnswer },
          answers: d.answers.map((a) => ({ ...a, accepted: a.id === acceptedAnswer })),
        };
        const previous = d.answers.find((a) => a.accepted);
        if (previous && previous.author.id !== d.question.author.id) next = bump(next, previous.author.id, -10);
        if (acceptedAnswer && answer.author.id !== d.question.author.id) next = bump(next, answer.author.id, 10);
        return next;
      });
      toast(acceptedAnswer ? 'Answer accepted' : 'Accepted mark removed');
    });

  const removeAnswer = (answer) =>
    run(async () => {
      await api(`/mod/answers/${answer.id}`, { method: 'DELETE' });
      toast('Answer deleted');
      reload();
    });

  const toggleClosed = () =>
    run(async () => {
      const { closed } = await api(`/mod/questions/${id}`, { method: 'PATCH', body: { closed: !question.closed } });
      setData((d) => ({ ...d, question: { ...d.question, closed } }));
      toast(closed ? 'Question closed' : 'Question reopened');
    });

  const removeQuestion = () =>
    run(async () => {
      await api(`/mod/questions/${id}`, { method: 'DELETE' });
      toast('Question deleted');
      navigate('/');
    });

  return (
    <div className="reading">
      <title>{`${question.title} | DevQnA`}</title>
      <article className="question">
        <h1>{question.title}</h1>
        <p className="muted">Asked {timeAgo(question.createdAt)}, viewed {plural(question.views, 'time')}</p>
        <Markdown>{question.body}</Markdown>
        <div className="question__foot">
          <div className="tags">{question.tags.map((t) => <TagLink key={t} tag={t} />)}</div>
          <Byline author={question.author} date={question.createdAt} verb="asked" />
        </div>
        {isModerator && (
          <div className="actions actions--mod">
            <span className="muted">Moderator tools</span>
            <button className="btn btn--quiet btn--small" disabled={busy} onClick={toggleClosed}>
              {question.closed ? 'Reopen question' : 'Close question'}
            </button>
            <ConfirmButton disabled={busy} confirmLabel="Confirm delete" onConfirm={removeQuestion}>Delete question</ConfirmButton>
          </div>
        )}
      </article>

      <section aria-labelledby="answers-title">
        <h2 id="answers-title">{answers.length ? plural(answers.length, 'answer') : 'No answers yet'}</h2>
        {isOwner && answers.length > 0 && !question.acceptedAnswer && (
          <p className="muted">Did one of these solve it? Accept it so others can find the fix.</p>
        )}
        {answers.map((a) => (
          <Answer key={a.id} answer={a} isOwner={isOwner} busy={busy} onVote={vote} onAccept={accept} onDelete={removeAnswer} />
        ))}
      </section>

      {question.closed && <p className="note">This question is closed, so it cannot take new answers.</p>}
      {!question.closed && user && (
        <AnswerForm
          questionId={id}
          onPosted={(answer) => setData((d) => ({ question: { ...d.question, answerCount: d.question.answerCount + 1 }, answers: [...d.answers, answer] }))}
        />
      )}
      {!question.closed && !user && (
        <div className="note">
          <p>Know the answer? Log in to share it.</p>
          <Link className="btn btn--primary" to="/login" state={{ from: `/questions/${id}` }}>Log in to answer</Link>
        </div>
      )}
    </div>
  );
}
