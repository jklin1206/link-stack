import { Failure } from '../../base/useTasks';

/** Reads quotes, commas and line breaks inside quotes, and a semicolon or a tab between cells. */
export function readCsv(text: string) {
  const source = text.replace(/^\uFEFF/, '');
  const head = source.replace(/"[^"]*"/g, '').split(/\r?\n/, 1)[0] ?? '';
  const countOf = (mark: string) => head.split(mark).length;
  const between = [',', ';', '\t'].reduce((a, b) => (countOf(b) > countOf(a) ? b : a));

  const rows: string[][] = [[]];
  let cell = '';
  let isQuoted = false;
  for (let at = 0; at < source.length; at += 1) {
    const mark = source[at]!;
    if (isQuoted) {
      if (mark !== '"') cell += mark;
      else if (source[at + 1] === '"') {
        cell += '"';
        at += 1;
      } else isQuoted = false;
    } else if (mark === '"' && !cell.trim()) {
      cell = '';
      isQuoted = true;
    } else if (mark === between || mark === '\n') {
      rows.at(-1)!.push(cell.trim());
      cell = '';
      if (mark === '\n') rows.push([]);
    } else cell += mark;
  }
  if (isQuoted) throw new Failure('A quote in the file has no end.');
  rows.at(-1)!.push(cell.trim());

  const [names = [], ...filled] = rows.filter((row) => row.some(Boolean));
  if (!filled.length) throw new Failure('The file has no lines.');
  const used = new Set<string>();
  const unique = names.map((name, at) => {
    const base = name || `Column ${at + 1}`;
    let own = base;
    for (let count = 2; used.has(own); count += 1) own = `${base} ${count}`;
    used.add(own);
    return own;
  });
  const lines = filled.map((row) =>
    Object.fromEntries(unique.map((name, at) => [name, row[at] ?? ''])),
  );
  const columns = unique.map((name) => ({
    name,
    samples: lines.slice(0, 2).map((line) => line[name] ?? ''),
  }));
  return { columns, lines };
}
