// Renders a small, safe subset of Markdown as React elements (never as raw HTML).
const KEYWORDS = new Set(
  ('abstract and as async await break case catch class const continue def default del do elif else except export extends ' +
    'false False finally for from function if import in instanceof interface is lambda let new None not null of or pass ' +
    'private protected public raise return static super switch this throw true True try typeof undefined var void while with yield ' +
    'SELECT FROM WHERE GROUP BY HAVING ORDER JOIN ON INSERT UPDATE DELETE AND OR NOT AS COUNT LIMIT').split(' '),
);

function highlight(code, language) {
  const comment = /^(py|python|bash|sh|shell|yaml)$/.test(language)
    ? '#[^\\n]*'
    : language === 'sql'
      ? '--[^\\n]*'
      : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
  const pattern = new RegExp(
    `(${comment})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Za-z_]\\w*)\\b`,
    'g',
  );
  const parts = [];
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    const [text, isComment, isString, isNumber, word] = match;
    const kind = isComment ? 'comment' : isString ? 'string' : isNumber ? 'number' : KEYWORDS.has(word) ? 'keyword' : null;
    if (!kind) continue;
    parts.push(code.slice(last, match.index), <span key={match.index} className={`tok-${kind}`}>{text}</span>);
    last = match.index + text.length;
  }
  parts.push(code.slice(last));
  return parts;
}

const INLINE = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\s](?:[^*\n]*[^*\s])?\*)/g;

const inline = (text) =>
  text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <em key={i}>{part.slice(1, -1)}</em>;
  });

function textBlocks(text, keyPrefix) {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, i) => {
      const key = `${keyPrefix}-${i}`;
      const lines = block.split('\n');
      if (lines.every((line) => /^[-*] /.test(line))) {
        return <ul key={key}>{lines.map((line, n) => <li key={n}>{inline(line.slice(2))}</li>)}</ul>;
      }
      return <p key={key}>{inline(block)}</p>;
    });
}

export default function Markdown({ children = '' }) {
  // Odd positions in the split are fenced code blocks.
  const segments = children.replace(/\r\n/g, '\n').split(/```([\w+-]*)\n?([\s\S]*?)(?:```|$)/g);
  const output = [];
  for (let i = 0; i < segments.length; i += 3) {
    output.push(...textBlocks(segments[i], i));
    if (i + 2 < segments.length) {
      const language = segments[i + 1].toLowerCase();
      output.push(
        <figure key={`code-${i}`} className="code">
          {language && <figcaption>{language}</figcaption>}
          <pre tabIndex={0}><code>{highlight(segments[i + 2].replace(/\n$/, ''), language)}</code></pre>
        </figure>,
      );
    }
  }
  return <div className="prose">{output}</div>;
}
