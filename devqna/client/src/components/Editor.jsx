import { useRef, useState } from 'react';
import Markdown from './Markdown.jsx';

export default function Editor({ id, value, onChange, rows = 9, placeholder, error }) {
  const [preview, setPreview] = useState(false);
  const input = useRef(null);

  function insertCode() {
    const { selectionStart: start, selectionEnd: end } = input.current;
    const selected = value.slice(start, end) || 'your code here';
    const before = value.slice(0, start);
    const block = `${before && !before.endsWith('\n') ? '\n' : ''}\`\`\`js\n${selected}\n\`\`\`\n`;
    onChange(before + block + value.slice(end));
    requestAnimationFrame(() => input.current?.focus());
  }

  return (
    <div className="editor">
      <div className="editor__bar">
        <button type="button" className="tab" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
        <button type="button" className="tab" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
        {!preview && <button type="button" className="tab editor__code" onClick={insertCode}>Add code block</button>}
      </div>
      {preview ? (
        <div className="editor__preview">
          {value.trim() ? <Markdown>{value}</Markdown> : <p className="muted">There is nothing to preview yet.</p>}
        </div>
      ) : (
        <textarea
          id={id}
          ref={input}
          rows={rows}
          value={value}
          maxLength={10000}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
