/*
 * A small reader for the Markdown that answers and posts use. It returns plain data and never HTML,
 * so nothing in the text can run.
 */

export type Inline =
  | string
  | { type: 'strong' | 'em' | 'del'; children: Inline[] }
  | { type: 'code'; text: string }
  | { type: 'link'; href: string; children: Inline[] }
  | { type: 'source'; id: string }
  | { type: 'break' };

export type Align = 'left' | 'center' | 'right' | undefined;
export type ListItem = { checked?: boolean; blocks: Block[] };
export type Block =
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'heading'; level: number; children: Inline[] }
  | { type: 'code'; lang: string; code: string }
  | { type: 'quote'; blocks: Block[] }
  | { type: 'list'; ordered: boolean; start: number; loose: boolean; items: ListItem[] }
  | { type: 'table'; head: Inline[][]; align: Align[]; rows: Inline[][][] }
  | { type: 'rule' };

/** Web, mail, a page of this app or a place on this page. Anything else is not a link. */
export function safeHref(href: string): string | undefined {
  // A browser drops tabs and reads a backslash as a slash, so neither may stand in an address.
  // oxlint-disable-next-line no-control-regex -- Control characters are what must not pass.
  if (!href || /[\u0000- \u007f\\]/.test(href)) return undefined;
  return /^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(href) ? href : undefined;
}

const marks = [
  ['**', 'strong'],
  ['__', 'strong'],
  ['~~', 'del'],
  ['*', 'em'],
  ['_', 'em'],
] as const;

const isWord = (letter: string | undefined) => !!letter && /[\p{L}\p{N}]/u.test(letter);

/** Where the mark closes, or -1. Code spans are stepped over. */
function closing(text: string, mark: string, from: number): number {
  for (let at = from; at < text.length; at += 1) {
    if (text[at] === '\\') {
      at += 1;
      continue;
    }
    if (text[at] === '`') {
      const end = text.indexOf('`', at + 1);
      if (end > at) at = end;
      continue;
    }
    if (!text.startsWith(mark, at) || at === from || /\s/.test(text[at - 1]!)) continue;
    // "**" inside a single star run belongs to the bold around it.
    if (mark.length === 1 && text[at + 1] === mark) {
      const end = closing(text, mark + mark, at + 2);
      if (end > 0) {
        at = end + 1;
        continue;
      }
    }
    if (mark[0] === '_' && isWord(text[at + mark.length])) continue;
    return at;
  }
  return -1;
}

/**
 * With `open`, the text still grows: a mark that has no end yet counts to the end of the text,
 * so no raw mark ever shows.
 */
export function readInline(text: string, open = false): Inline[] {
  const out: Inline[] = [];
  let plain = '';
  const push = (node?: Inline) => {
    if (plain) out.push(plain);
    plain = '';
    if (node !== undefined) out.push(node);
  };
  for (let at = 0; at < text.length; at += 1) {
    const rest = text.slice(at);
    const letter = text[at]!;
    if (letter === '\\' && /^\\[!-/:-@[-`{-~]/.test(rest)) {
      plain += text[(at += 1)];
      continue;
    }
    if (letter === '\n') {
      const hard = plain.endsWith('  ') || plain.endsWith('\\');
      plain = plain.replace(/( +|\\)$/, '');
      if (hard) push({ type: 'break' });
      else plain += ' ';
      continue;
    }
    if (letter === '`') {
      const ticks = /^`+/.exec(rest)![0];
      const end = text.indexOf(ticks, at + ticks.length);
      if (end > 0) {
        push({ type: 'code', text: text.slice(at + ticks.length, end).replaceAll('\n', ' ') });
        at = end + ticks.length - 1;
        continue;
      }
      if (open) {
        const code = text.slice(at + ticks.length).replace(/`+$/, '');
        push(code ? { type: 'code', text: code } : undefined);
        break;
      }
      plain += ticks;
      at += ticks.length - 1;
      continue;
    }
    const image = letter === '!' && text[at + 1] === '[';
    if (letter === '[' || image) {
      const from = at + (image ? 1 : 0);
      const source = /^\[\^([\w-]+)\]/.exec(text.slice(from));
      if (source) {
        push({ type: 'source', id: source[1]! });
        at = from + source[0].length - 1;
        continue;
      }
      const found =
        /^\[((?:\\.|[^\]\\]|\[[^\]]*\])*)\]\(\s*([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)(?:\s+"[^"]*")?\s*\)/.exec(
          text.slice(from),
        );
      if (found) {
        const href = safeHref(found[2]!);
        const children = readInline(found[1] || found[2]!);
        // A picture from elsewhere would tell its server who reads, so it stays a link.
        if (href) push({ type: 'link', href, children });
        else {
          push();
          out.push(...children);
        }
        at = from + found[0].length - 1;
        continue;
      }
      if (open) {
        const half = /^\[([^\]]*)(\](\([^)]*)?)?$/.exec(text.slice(from));
        if (half) {
          push();
          if (!half[1]!.startsWith('^')) out.push(...readInline(half[1]!, true));
          break;
        }
      }
    }
    if (letter === '<') {
      const auto = /^<((?:https?:\/\/|mailto:)[^\s<>]+)>/.exec(rest);
      if (auto && safeHref(auto[1]!)) {
        push({ type: 'link', href: auto[1]!, children: [auto[1]!.replace(/^mailto:/, '')] });
        at += auto[0].length - 1;
        continue;
      }
    }
    if (letter === 'h' && !isWord(text[at - 1])) {
      const bare = /^https?:\/\/[^\s<>"'`]*[^\s<>"'`.,:;!?)\]*_~]/.exec(rest);
      if (bare && safeHref(bare[0])) {
        push({ type: 'link', href: bare[0], children: [bare[0].replace(/^https?:\/\//, '')] });
        at += bare[0].length - 1;
        continue;
      }
    }
    const mark = marks.find(([sign]) => rest.startsWith(sign));
    if (mark) {
      const [sign, type] = mark;
      const after = text[at + sign.length];
      const canOpen =
        after !== undefined && !/\s/.test(after) && !(sign[0] === '_' && isWord(text[at - 1]));
      if (canOpen) {
        const end = closing(text, sign, at + sign.length);
        if (end > 0) {
          push({ type, children: readInline(text.slice(at + sign.length, end), open) });
          at = end + sign.length - 1;
          continue;
        }
        if (open) {
          const inner = text.slice(at + sign.length);
          // Half of the closing mark may already be here.
          const cut = sign.length === 2 && inner.endsWith(sign[0]!) ? inner.slice(0, -1) : inner;
          push({ type, children: readInline(cut, true) });
          break;
        }
      }
      if (open && at + sign.length === text.length && (at === 0 || /\s/.test(text[at - 1]!))) break;
      plain += sign;
      at += sign.length - 1;
      continue;
    }
    plain += letter;
  }
  push();
  return out;
}

const fence = /^ {0,3}(`{3,}|~{3,})\s*([^`\s]*)/;
const heading = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;
const rule = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const bullet = /^( *)([-*+]|\d{1,9}[.)])(?: +|$)(.*)$/;
const quote = /^ {0,3}> ?/;
const separator = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

const cells = (line: string) => {
  const inner = line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '');
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll('\\|', '|'));
};
const startsTable = (line: string, next: string | undefined) =>
  line.includes('|') && next !== undefined && next.includes('-') && separator.test(next);
const startsBlock = (line: string, next: string | undefined) =>
  fence.test(line) ||
  heading.test(line) ||
  rule.test(line) ||
  quote.test(line) ||
  /^ {0,3}([-*+]|1[.)]) +\S/.test(line) ||
  startsTable(line, next);

function readLines(lines: string[], open: boolean, depth: number): Block[] {
  const blocks: Block[] = [];
  /** Only the last block can still grow. */
  const grows = (end: number) => open && lines.slice(end).every((line) => !line.trim());
  let at = 0;
  while (at < lines.length) {
    const line = lines[at]!;
    if (!line.trim()) {
      at += 1;
      continue;
    }
    const fenced = fence.exec(line);
    if (fenced) {
      const [, sign, lang] = fenced as unknown as [string, string, string];
      const indent = line.length - line.trimStart().length;
      const code: string[] = [];
      const ends = new RegExp(`^ {0,3}${sign[0]}{${sign.length},}\\s*$`);
      for (at += 1; at < lines.length && !ends.test(lines[at]!); at += 1) {
        code.push(lines[at]!.replace(new RegExp(`^ {0,${indent}}`), ''));
      }
      at += 1;
      // Half of the closing fence is not code.
      if (open && at > lines.length && /^ {0,3}[`~]{1,}$/.test(code.at(-1) ?? '')) code.pop();
      blocks.push({ type: 'code', lang, code: code.join('\n') });
      continue;
    }
    const head = heading.exec(line);
    if (head) {
      at += 1;
      blocks.push({
        type: 'heading',
        level: head[1]!.length,
        children: readInline(head[2]!, grows(at)),
      });
      continue;
    }
    if (rule.test(line)) {
      at += 1;
      blocks.push({ type: 'rule' });
      continue;
    }
    if (quote.test(line) && depth < 6) {
      const inner: string[] = [];
      while (at < lines.length && lines[at]!.trim()) {
        const next = lines[at]!;
        if (!quote.test(next) && startsBlock(next, lines[at + 1])) break;
        inner.push(next.replace(quote, ''));
        at += 1;
      }
      blocks.push({ type: 'quote', blocks: readLines(inner, grows(at), depth + 1) });
      continue;
    }
    const first = bullet.exec(line);
    if (first && depth < 6) {
      const ordered = /\d/.test(first[2]!);
      const base = first[1]!.length;
      const raw: string[][] = [];
      let loose = false;
      let width = 0;
      let wasBlank = false;
      for (; at < lines.length; at += 1) {
        const next = lines[at]!;
        const found = bullet.exec(next);
        const indent = next.length - next.trimStart().length;
        if (found && found[1]!.length <= base + 1 && /\d/.test(found[2]!) === ordered) {
          if (rule.test(next)) break;
          if (wasBlank) loose = true;
          width = base + found[2]!.length + 1;
          raw.push([found[3]!]);
          wasBlank = false;
          continue;
        }
        if (!next.trim()) {
          wasBlank = true;
          continue;
        }
        const inside = indent >= Math.min(width, base + 2);
        if (!inside && (wasBlank || startsBlock(next, lines[at + 1]) || bullet.test(next))) break;
        const own = raw.at(-1)!;
        if (wasBlank) own.push('');
        wasBlank = false;
        own.push(next.slice(Math.min(indent, width)));
      }
      const items = raw.map((own, index): ListItem => {
        const task = /^\[([ xX])\](?: +|$)/.exec(own[0]!);
        const text = task ? [own[0]!.slice(task[0].length), ...own.slice(1)] : own;
        const blocksOf = readLines(text, grows(at) && index === raw.length - 1, depth + 1);
        return { ...(task && { checked: task[1] !== ' ' }), blocks: blocksOf };
      });
      blocks.push({
        type: 'list',
        ordered,
        start: ordered ? Number.parseInt(first[2]!, 10) : 1,
        loose,
        items,
      });
      continue;
    }
    if (startsTable(line, lines[at + 1])) {
      const names = cells(line);
      const align = cells(lines[at + 1]!).map((cell): Align => {
        const [left, right] = [cell.startsWith(':'), cell.endsWith(':')];
        return right ? (left ? 'center' : 'right') : left ? 'left' : undefined;
      });
      const rows: string[][] = [];
      for (at += 2; at < lines.length && lines[at]!.trim().includes('|'); at += 1) {
        rows.push(cells(lines[at]!));
      }
      const growing = grows(at);
      blocks.push({
        type: 'table',
        head: names.map((name) => readInline(name)),
        align: names.map((_, index) => align[index]),
        rows: rows.map((row, r) =>
          names.map((_, c) => readInline(row[c] ?? '', growing && r === rows.length - 1)),
        ),
      });
      continue;
    }
    const text = [line.trim()];
    for (at += 1; at < lines.length; at += 1) {
      const next = lines[at]!;
      if (!next.trim() || startsBlock(next, lines[at + 1])) break;
      text.push(next.trimStart());
    }
    blocks.push({ type: 'paragraph', children: readInline(text.join('\n'), grows(at)) });
  }
  return blocks;
}

/** The end of a text that still grows, without what would show as a raw mark for a moment. */
function holdBack(text: string): string {
  const lines = text.split('\n');
  // An open fence takes every line as it is.
  let inFence = '';
  for (const line of lines) {
    const sign = fence.exec(line)?.[1];
    if (inFence) {
      if (sign?.startsWith(inFence) && /^\s*[`~]+\s*$/.test(line)) inFence = '';
    } else if (sign) inFence = sign;
  }
  if (inFence) return text;
  const last = lines.at(-1)!;
  // A marker with nothing after it: "#", "-", "1.", "> ", "- [ ", "``".
  if (
    /^\s*(#{1,6}|[-*+]|\d{1,9}[.)]?|>+|[-*+] +\[[ xX]?\]?|`{1,3}[\w-]*|[-*_]{2,})\s*$/.test(last)
  ) {
    lines.pop();
    return holdBack(lines.join('\n'));
  }
  // A table shows once its line of dashes is here.
  let from = lines.length;
  while (from > 0 && lines[from - 1]!.trimStart().startsWith('|')) from -= 1;
  if (from < lines.length) {
    const table = lines.slice(from);
    const whole = table[1] !== undefined && /-/.test(table[1]) && separator.test(table[1]);
    if (!whole || table.length === 2) {
      if (!whole || !text.endsWith('\n')) return lines.slice(0, from).join('\n');
    }
  }
  return lines.join('\n');
}

export function readMarkdown(text: string, { open = false } = {}): Block[] {
  const clean = text.replace(/\r\n?/g, '\n').replaceAll('\t', '    ');
  return readLines((open ? holdBack(clean) : clean).split('\n'), open, 0);
}

/** The words without the marks, for a title, a preview or the clipboard. */
export function plainText(text: string): string {
  const inline = (nodes: Inline[]): string =>
    nodes
      .map((node) =>
        typeof node === 'string'
          ? node
          : 'children' in node
            ? inline(node.children)
            : 'text' in node
              ? node.text
              : node.type === 'break'
                ? ' '
                : '',
      )
      .join('');
  const block = (node: Block): string => {
    if (node.type === 'paragraph' || node.type === 'heading') return inline(node.children);
    if (node.type === 'code') return node.code;
    if (node.type === 'quote') return node.blocks.map(block).join(' ');
    if (node.type === 'list')
      return node.items.map((item) => item.blocks.map(block).join(' ')).join(' ');
    if (node.type === 'table')
      return [node.head, ...node.rows].map((row) => row.map(inline).join(' ')).join(' ');
    return '';
  };
  return readMarkdown(text).map(block).join(' ').replace(/\s+/g, ' ').trim();
}
