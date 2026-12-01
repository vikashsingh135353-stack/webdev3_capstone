import { useState } from 'react';
import { CloseIcon } from './Icons.jsx';

export default function TagInput({ id, tags, onChange, draft, onDraft, suggestions = [], error }) {
  const [focused, setFocused] = useState(false);

  function add(raw) {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, '-');
    if (tag && !tags.includes(tag) && tags.length < 5) onChange([...tags, tag]);
    onDraft('');
  }

  const matches = suggestions.filter((s) => !tags.includes(s) && s.includes(draft.trim().toLowerCase())).slice(0, 8);

  return (
    <div>
      <div className="tag-input" data-invalid={Boolean(error)}>
        {tags.map((tag) => (
          <button type="button" key={tag} className="tag" aria-label={`Remove ${tag}`} onClick={() => onChange(tags.filter((t) => t !== tag))}>
            {tag} <CloseIcon />
          </button>
        ))}
        <input
          id={id}
          value={draft}
          disabled={tags.length >= 5}
          placeholder={tags.length >= 5 ? 'Five tags added' : 'Type a tag, then press Enter'}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            add(draft);
          }}
          onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value.slice(0, -1)) : onDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(draft);
            } else if (e.key === 'Backspace' && !draft) onChange(tags.slice(0, -1));
          }}
        />
      </div>
      {matches.length > 0 && tags.length < 5 && (
        <div className="tag-suggestions" data-active={focused}>
          <span className="muted">Popular:</span>
          {matches.map((s) => (
            // onMouseDown keeps the input from blurring and adding the half-typed text.
            <button type="button" key={s} className="tag tag--ghost" onMouseDown={(e) => e.preventDefault()} onClick={() => add(s)}>{s}</button>
          ))}
        </div>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
