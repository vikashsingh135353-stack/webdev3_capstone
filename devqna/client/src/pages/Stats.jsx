import { useState } from 'react';
import { Link } from 'react-router-dom';
import Scene from '../three/index.jsx';
import { Avatar, Empty, ErrorNote, Loading } from '../components/Shared.jsx';
import { useApi } from '../lib/useApi.js';
import { duration, plural } from '../lib/format.js';

const COLUMNS = [
  ['questions', 'Questions'],
  ['answerRate', 'Answered'],
  ['accepted', 'Solved'],
  ['votes', 'Upvotes'],
  ['views', 'Views'],
  ['stale', 'Waiting 3+ days'],
];

function Detail({ row }) {
  const helpers = useApi(`/stats/tags/${encodeURIComponent(row.tag)}/helpers`);
  return (
    <section className="panel detail" aria-live="polite">
      <h2>{row.tag}</h2>
      <p>{row.answered} of {plural(row.questions, 'question')} answered.</p>
      <dl className="detail__facts">
        <div><dt>Typical wait for a first answer</dt><dd>{duration(row.hoursToFirstAnswer)}</dd></div>
        <div><dt>Answers written</dt><dd>{row.answers}</dd></div>
      </dl>
      <h3>People who help most here</h3>
      {helpers.data?.helpers.length === 0 && <p className="muted">Nobody yet. Yours could be the first answer.</p>}
      <ol className="leaders">
        {helpers.data?.helpers.map((h) => (
          <li key={h.id}>
            <Avatar name={h.name} />
            <Link to={`/users/${h.id}`}>{h.name}</Link>
            <small>{plural(h.votes, 'vote')}</small>
          </li>
        ))}
      </ol>
      <div className="actions">
        <Link className="btn btn--primary btn--small" to={`/?tag=${encodeURIComponent(row.tag)}`}>View questions</Link>
        {row.stale > 0 && <Link className="btn btn--small" to={`/unanswered?tag=${encodeURIComponent(row.tag)}`}>Help with waiting ones</Link>}
      </div>
    </section>
  );
}

export default function Stats() {
  const { data, error, loading, reload } = useApi('/stats/tags');
  const [picked, setPicked] = useState(null);
  const [sort, setSort] = useState('questions');

  if (loading) return <Loading rows={5} />;
  if (error) return <ErrorNote error={error} onRetry={reload} />;
  if (!data.tags.length) {
    return <Empty title="No statistics yet"><p>Tag statistics appear after the first question is asked.</p></Empty>;
  }

  const { summary, tags } = data;
  const selected = tags.find((t) => t.tag === picked) || tags[0];
  const rows = [...tags].sort((a, b) => b[sort] - a[sort] || a.tag.localeCompare(b.tag));
  const rate = summary.questions ? Math.round((summary.answered / summary.questions) * 100) : 0;

  return (
    <>
      <title>Tag statistics | DevQnA</title>
      <div className="page-head">
        <h1>Tag statistics</h1>
        <p>
          {rate}% of {plural(summary.questions, 'question')} have an answer, {summary.accepted} are marked solved and{' '}
          {summary.stale} have waited more than {data.staleDays} days.
        </p>
      </div>

      <div className="columns columns--stats">
        <section className="skyline">
          <Scene view="skyline" tags={tags} selected={selected.tag} onSelect={setPicked} />
          <p className="legend">
            <span><i className="dot dot--green" />Answered</span>
            <span><i className="dot dot--coral" />Unanswered</span>
            <span>Height shows the number of questions. Drag to turn.</span>
          </p>
        </section>
        <Detail row={selected} />
      </div>

      <div className="table-wrap">
        <table>
          <caption className="sr-only">Statistics for each tag. Column headings sort the table.</caption>
          <thead>
            <tr>
              <th scope="col">Tag</th>
              {COLUMNS.map(([key, label]) => (
                <th key={key} scope="col" aria-sort={sort === key ? 'descending' : 'none'}>
                  <button onClick={() => setSort(key)}>{label}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.tag} data-selected={row.tag === selected.tag}>
                <th scope="row"><button className="tag" onClick={() => setPicked(row.tag)}>{row.tag}</button></th>
                <td>{row.questions}</td>
                <td>
                  <span className="meter" style={{ '--value': `${row.answerRate}%` }} />
                  {row.answerRate}%
                </td>
                <td>{row.accepted}</td>
                <td>{row.votes}</td>
                <td>{row.views}</td>
                <td className={row.stale ? 'is-waiting' : ''}>{row.stale}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
