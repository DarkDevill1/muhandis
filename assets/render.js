/**
 * Turning a model's text into HTML with real mathematics.
 *
 * The model writes LaTeX inside sentences, and the page must not show it as
 * source. Display math ($$...$$) is split first so a display block is never
 * mistaken for two inline ones, the rest of the text is escaped, and KaTeX
 * renders each piece. When KaTeX is missing the source is shown escaped, which
 * is ugly but never wrong, and that is the behaviour the tests pin down.
 */

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Split text into text, inline math and display math pieces, in order. */
export function splitMath(text) {
  const source = String(text || '');
  const pieces = [];
  let index = 0;
  while (index < source.length) {
    const display = source.indexOf('$$', index);
    const inline = source.indexOf('$', index);
    const next = display !== -1 && (inline === -1 || display <= inline) ? display : inline;
    if (next === -1) {
      pieces.push({ type: 'text', value: source.slice(index) });
      break;
    }
    if (next > index) pieces.push({ type: 'text', value: source.slice(index, next) });
    if (next === display) {
      const end = source.indexOf('$$', next + 2);
      if (end === -1) {
        pieces.push({ type: 'text', value: source.slice(next) });
        break;
      }
      pieces.push({ type: 'display', value: source.slice(next + 2, end) });
      index = end + 2;
    } else {
      const end = source.indexOf('$', next + 1);
      if (end === -1) {
        pieces.push({ type: 'text', value: source.slice(next) });
        break;
      }
      const body = source.slice(next + 1, end);
      // The usual rule for telling mathematics from money: the dollar must hug
      // its content. "$F = ma$" is math, "$5 and $6" is a price list.
      if (!body.trim() || /^\s/.test(body) || /\s$/.test(body) || /^[\d.,]+$/.test(body)) {
        pieces.push({ type: 'text', value: '$' });
        index = next + 1;
        continue;
      }
      pieces.push({ type: 'inline', value: body });
      index = end + 1;
    }
  }
  // Join neighbouring text pieces, so the caller gets clean runs.
  const merged = [];
  for (const piece of pieces) {
    const last = merged[merged.length - 1];
    if (piece.type === 'text' && last && last.type === 'text') last.value += piece.value;
    else merged.push({ ...piece });
  }
  return merged.filter((piece) => piece.value !== '');
}

/**
 * Render one field. Paragraphs are kept: a blank line becomes a new paragraph,
 * a single newline becomes a line break, so a worked step reads as written.
 */
export function mathToHtml(text, katex) {
  const source = String(text || '');
  if (!source.trim()) return '';
  const paragraphs = source.split(/\n{2,}/);
  return paragraphs
    .map((paragraph) => {
      const pieces = splitMath(paragraph);
      const html = pieces
        .map((piece) => {
          if (piece.type === 'text') return escapeHtml(piece.value).replace(/\n/g, '<br>');
          if (!katex) return '<code>' + escapeHtml(piece.value) + '</code>';
          try {
            return katex.renderToString(piece.value, {
              displayMode: piece.type === 'display',
              throwOnError: false,
              strict: false,
              trust: false
            });
          } catch (error) {
            return '<code>' + escapeHtml(piece.value) + '</code>';
          }
        })
        .join('');
      return '<p>' + html + '</p>';
    })
    .join('');
}
