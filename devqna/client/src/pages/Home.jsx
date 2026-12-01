import { useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Scene from '../three/index.jsx';
import SearchForm from '../components/SearchForm.jsx';
import { Avatar, Empty, ErrorNote, Loading, Pagination, QuestionRow } from '../components/Shared.jsx';
import { useApi } from '../lib/useApi.js';
import { daysSince, plural } from '../lib/format.js';

const FILTERS = [
  ['', 'All'],
  ['unanswered', 'No answers'],
  ['accepted', 'Solved'],
];

function Hero({ stats, onTag }) {
  const summary = stats?.summary;
  return (
    <section className="hero">
      <div className="hero__text">
        <h1>Stuck on your code? Ask it here.</h1>
        <p>A question and answer space for beginner programmers. No question is too small.</p>
        <SearchForm />
        {summary && (
          <p className="hero__facts">
            <strong>{summary.questions}</strong> questions, <strong>{summary.answers}</strong> answers and{' '}
            <strong>{summary.members}</strong> members so far.
          </p>
        )}
      </div>
      <div className="hero__map">
        {stats?.tags.length > 0 && <Scene view="constellation" tags={stats.tags} links={stats.links} onSelect={onTag} />}
        <p className="legend">
          <span><i className="dot dot--green" />All answered</span>
          <span><i className="dot dot--violet" />Some open</span>
          <span><i className="dot dot--coral" />Waiting 3+ days</span>
        </p>
      </div>
    </section>
  );
}

function Sidebar() {
  const stale = useApi('/questions/stale?limit=4');
  const leaders = useApi('/users/leaderboard');
  return (
    <aside className="sidebar">
      <section className="panel panel--waiting">
        <h2>Waiting for help</h2>
        {stale.data?.items.length === 0 && <p className="muted">Every older question has an answer.</p>}
        <ul className="list">
          {stale.data?.items.map((q) => (
            <li key={q.id}>
              <Link to={`/questions/${q.id}`}>{q.title}</Link>
              <small>Waiting {plural(daysSince(q.createdAt), 'day')}</small>
            </li>
          ))}
        </ul>
        {stale.data?.total > 4 && <Link to="/unanswered">See all {stale.data.total} waiting questions</Link>}
      </section>
      <section className="panel">
        <h2>Top helpers</h2>
        <ol className="leaders">
          {leaders.data?.users.map((u) => (
            <li key={u.id}>
              <Avatar name={u.name} />
              <Link to={`/users/${u.id}`}>{u.name}</Link>
              <span className="rep">{u.reputation}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="panel">
        <h2>How points work</h2>
        <dl className="points">
          <div><dt>+5</dt><dd>Someone upvotes your answer</dd></div>
          <div><dt>+10</dt><dd>The asker accepts your answer</dd></div>
        </dl>
      </section>
    </aside>
  );
}

export default function Home() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const listRef = useRef(null);
  const q = params.get('q') || '';
  const tag = params.get('tag') || '';
  const filter = params.get('filter') || '';
  const sort = params.get('sort') || 'newest';
  const page = Number(params.get('page')) || 1;
  const searching = Boolean(q || tag);

  const query = new URLSearchParams({ q, tag, filter, sort, page }).toString();
  const list = useApi(`/questions?${query}`);
  const stats = useApi(searching ? null : '/stats/tags');

  function update(changes) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  }

  let heading = 'Recent questions';
  if (tag && q) heading = `Results for “${q}” in ${tag}`;
  else if (tag) heading = `Questions tagged ${tag}`;
  else if (q) heading = `Results for “${q}”`;
  else if (sort === 'views') heading = 'Most viewed questions';
  else if (sort === 'active') heading = 'Recently active questions';

  return (
    <>
      <title>{searching ? `${heading} | DevQnA` : 'DevQnA | Questions for beginner programmers'}</title>
      {!searching && <Hero stats={stats.data} onTag={(t) => navigate(`/?tag=${encodeURIComponent(t)}`)} />}
      <div className="columns">
        <section ref={listRef} aria-labelledby="list-title">
          <div className="list-head">
            {searching ? <h1 id="list-title">{heading}</h1> : <h2 id="list-title">{heading}</h2>}
            {list.data && <p className="muted">{plural(list.data.total, 'question')}</p>}
            {searching && <button className="btn btn--quiet btn--small" onClick={() => setParams({})}>Clear search</button>}
          </div>
          <div className="toolbar">
            <div className="segmented" role="group" aria-label="Filter questions">
              {FILTERS.map(([value, label]) => (
                <button key={label} aria-pressed={filter === value} onClick={() => update({ filter: value })}>{label}</button>
              ))}
            </div>
            <label className="sort">
              Sort by
              <select value={sort} onChange={(e) => update({ sort: e.target.value })}>
                <option value="newest">Newest</option>
                <option value="active">Recent activity</option>
                <option value="views">Most viewed</option>
              </select>
            </label>
          </div>

          {list.loading && <Loading rows={4} />}
          {list.error && <ErrorNote error={list.error} onRetry={list.reload} />}
          {list.data?.items.length === 0 && (
            <Empty title="No questions match">
              <p>Try fewer words or another tag, or ask the question yourself.</p>
              <Link className="btn btn--primary" to="/ask">Ask question</Link>
            </Empty>
          )}
          <div className="qlist">
            {list.data?.items.map((item) => <QuestionRow key={item.id} question={item} />)}
          </div>
          {list.data && (
            <Pagination
              page={list.data.page}
              pages={list.data.pages}
              onChange={(n) => {
                update({ page: n > 1 ? String(n) : '' });
                listRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          )}
        </section>
        <Sidebar />
      </div>
    </>
  );
}
