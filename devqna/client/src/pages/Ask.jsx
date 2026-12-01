import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import Editor from '../components/Editor.jsx';
import TagInput from '../components/TagInput.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../lib/useApi.js';
import { plural } from '../lib/format.js';

const COMMON = new Set('about does doing from have into that their there these this what when where which while why with would should could your how the and not can get'.split(' '));

/** Looks for existing questions that share the most distinctive word in the title. */
function useSimilar(title) {
  const [matches, setMatches] = useState([]);
  const word = title.toLowerCase().split(/[^a-z0-9+#]+/)
    .filter((w) => w.length > 2 && !COMMON.has(w))
    .sort((a, b) => b.length - a.length)[0];

  useEffect(() => {
    if (!word) {
      setMatches([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api(`/questions?limit=4&q=${encodeURIComponent(word)}`, { signal: controller.signal })
        .then((data) => setMatches(data.items))
        .catch(() => {});
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [word]);

  return matches;
}

export default function Ask() {
  const navigate = useNavigate();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState([]);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState({ message: '', fields: {} });
  const [busy, setBusy] = useState(false);
  const popular = useApi('/stats/tags');
  const similar = useSimilar(title);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setProblem({ message: '', fields: {} });
    const pending = draft.trim();
    try {
      const { question } = await api('/questions', {
        method: 'POST',
        body: { title, body, tags: pending ? [...tags, pending] : tags },
      });
      toast('Question published');
      navigate(`/questions/${question.id}`);
    } catch (error) {
      setProblem({ message: error.message, fields: error.fields || {} });
      setBusy(false);
    }
  }

  const { fields, message } = problem;
  return (
    <div className="columns">
      <title>Ask a question | DevQnA</title>
      <form className="form panel panel--form" onSubmit={submit} noValidate>
        <h1>Ask a question</h1>
        <div className="field">
          <label htmlFor="title">Title</label>
          <p className="hint">Sum up the problem in one sentence.</p>
          <input id="title" value={title} maxLength={150} aria-invalid={Boolean(fields.title)} placeholder="Why does my loop skip the last item?" onChange={(e) => setTitle(e.target.value)} />
          {fields.title && <p className="field-error">{fields.title}</p>}
        </div>
        {similar.length > 0 && (
          <div className="similar">
            <h2>Already asked? Check these first</h2>
            <ul className="list">
              {similar.map((q) => (
                <li key={q.id}>
                  <Link to={`/questions/${q.id}`} target="_blank">{q.title}</Link>
                  <small>{plural(q.answerCount, 'answer')}</small>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="field">
          <label htmlFor="body">Details</label>
          <p className="hint">Show your code, what you expected and what happened.</p>
          <Editor id="body" value={body} onChange={setBody} error={fields.body} placeholder="I expected the total to be 6, but I get 3." />
        </div>
        <div className="field">
          <label htmlFor="tags">Tags</label>
          <p className="hint">One to five topics, such as the language you are using.</p>
          <TagInput id="tags" tags={tags} onChange={setTags} draft={draft} onDraft={setDraft} error={fields.tags} suggestions={popular.data?.tags.map((t) => t.tag)} />
        </div>
        {message && !Object.keys(fields).length && <p className="field-error" role="alert">{message}</p>}
        {Object.keys(fields).length > 0 && <p className="field-error" role="alert">Fix the highlighted fields, then publish again.</p>}
        <button className="btn btn--primary" disabled={busy}>{busy ? 'Publishing' : 'Publish question'}</button>
      </form>
      <aside className="sidebar">
        <section className="panel">
          <h2>Get a faster answer</h2>
          <ul className="tips">
            <li>Paste the smallest piece of code that shows the problem.</li>
            <li>Copy the exact error message.</li>
            <li>Say what you already tried.</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
