import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Scene from '../three/index.jsx';
import { Empty, ErrorNote, Loading, Pagination, QuestionRow } from '../components/Shared.jsx';
import { useApi } from '../lib/useApi.js';
import { daysSince, plural } from '../lib/format.js';

export default function Unanswered() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tag = params.get('tag') || '';
  const page = Number(params.get('page')) || 1;
  const { data, error, loading, reload } = useApi(`/questions/stale?${new URLSearchParams({ tag, page })}`);

  return (
    <>
      <title>Unanswered for 3 days | DevQnA</title>
      <section className="banner">
        <div className="banner__text">
          <h1>Unanswered for 3 days</h1>
          <p>These people are still stuck. The higher a lantern floats, the longer its question has waited.</p>
          {data && <p className="banner__count"><strong>{data.total}</strong> {data.total === 1 ? 'question is' : 'questions are'} waiting{tag && ` in ${tag}`}.</p>}
          {tag && <button className="btn btn--quiet btn--small" onClick={() => setParams({})}>Show every tag</button>}
        </div>
        {data?.items.length > 0 && <Scene view="lanterns" questions={data.items} onSelect={(id) => navigate(`/questions/${id}`)} />}
      </section>

      <div className="reading reading--wide">
        {loading && <Loading />}
        {error && <ErrorNote error={error} onRetry={reload} />}
        {data?.items.length === 0 && (
          <Empty title="Nothing is waiting">
            <p>Every question older than {data.days} days has at least one answer.</p>
            <Link className="btn btn--primary" to="/">Browse questions</Link>
          </Empty>
        )}
        <div className="qlist">
          {data?.items.map((q) => (
            <QuestionRow key={q.id} question={q} extra={<span className="waiting-for">Waiting {plural(daysSince(q.createdAt), 'day')}</span>} />
          ))}
        </div>
        {data && <Pagination page={data.page} pages={data.pages} onChange={(n) => setParams({ ...(tag && { tag }), page: String(n) })} />}
      </div>
    </>
  );
}
