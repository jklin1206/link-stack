/** One change to Markdown text: put `insert` over `from` to `to`, then select `start` to `end`. */
export type Edit = { from: number; to: number; insert: string; start: number; end: number };

export type BlockKind = 'heading' | 'bullets' | 'numbers' | 'quote';

const blocks: Record<BlockKind, RegExp> = {
  heading: /^#{1,6} /,
  bullets: /^[-*] /,
  numbers: /^\d+\. /,
  quote: /^> /,
};
const anyBlock = /^(#{1,6} |[-*] |\d+\. |> )/;

const inline = {
  bold: /\*\*[^*\n]+\*\*/g,
  italic: /(?<![_\w])_[^_\n]+_(?![_\w])|(?<!\*)\*[^*\n]+\*(?!\*)/g,
  code: /`[^`\n]+`/g,
  link: /(?<!!)\[[^\]\n]*\]\([^)\n]*\)/g,
};

const lineAt = (value: string, start: number, end: number) => {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  const next = value.indexOf('\n', end > start && value[end - 1] === '\n' ? end - 1 : end);
  return { from, to: next < 0 ? value.length : next };
};

/** Which marks the selection stands in, for the pressed state of the buttons. */
export function activeMarks(value: string, start: number, end: number) {
  const found = new Set<string>();
  const { from, to } = lineAt(value, start, end);
  const line = value.slice(from, to);
  for (const [name, mark] of Object.entries(inline)) {
    for (const match of line.matchAll(mark)) {
      const [open, close] = [from + match.index, from + match.index + match[0].length];
      if (start > open && end < close) found.add(name);
      if (start === open && end === close) found.add(name);
    }
  }
  for (const [name, mark] of Object.entries(blocks)) if (mark.test(line)) found.add(name);
  return found;
}

export function toggleInline(value: string, start: number, end: number, mark: string): Edit {
  const name = mark === '**' ? 'bold' : mark === '`' ? 'code' : 'italic';
  const { from, to } = lineAt(value, start, end);
  for (const match of value.slice(from, to).matchAll(inline[name])) {
    const [open, close] = [from + match.index, from + match.index + match[0].length];
    if (start < open || end > close) continue;
    const text = value.slice(open + mark.length, close - mark.length);
    const clamp = (at: number) =>
      open + Math.max(0, Math.min(at - open - mark.length, text.length));
    return { from: open, to: close, insert: text, start: clamp(start), end: clamp(end) };
  }
  // Spaces at the ends stay outside, or the mark does not count.
  while (start < end && /\s/.test(value[start]!)) start += 1;
  while (end > start && /\s/.test(value[end - 1]!)) end -= 1;
  const text = value.slice(start, end);
  return {
    from: start,
    to: end,
    insert: `${mark}${text}${mark}`,
    start: start + mark.length,
    end: start + mark.length + text.length,
  };
}

export function toggleBlock(value: string, start: number, end: number, kind: BlockKind): Edit {
  const { from, to } = lineAt(value, start, end);
  const lines = value.slice(from, to).split('\n');
  const isOn = lines.every((line) => blocks[kind].test(line));
  const changed = lines.map((line, at) => {
    const bare = line.replace(anyBlock, '');
    if (isOn) return bare;
    const prefix = { heading: '## ', bullets: '- ', numbers: `${at + 1}. `, quote: '> ' }[kind];
    return prefix + bare;
  });
  const insert = changed.join('\n');
  if (start === end) {
    const caret = Math.max(from, start + insert.length - (to - from));
    return { from, to, insert, start: caret, end: caret };
  }
  return { from, to, insert, start: from, end: from + insert.length };
}

/** Enter in a list or a quote starts the next item. Enter on an empty item ends the list. */
export function continueList(value: string, start: number, end: number): Edit | null {
  if (start !== end) return null;
  const { from } = lineAt(value, start, start);
  const match = /^(\s*)([-*] |(\d+)\. |> )/.exec(value.slice(from, start));
  if (!match) return null;
  const [whole, indent = '', mark = '', number] = match;
  if (start - from === whole.length) return { from, to: start, insert: '', start: from, end: from };
  const insert = `\n${indent}${number ? `${Number(number) + 1}. ` : mark}`;
  const caret = start + insert.length;
  return { from: start, to: start, insert, start: caret, end: caret };
}
