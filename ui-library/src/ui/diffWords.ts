export type DiffPiece = { kind: 'same' | 'out' | 'in'; text: string };

/** One or two equal words between two changes read as noise, so they join the change. */
function joined(pieces: DiffPiece[]): DiffPiece[] {
  const result: DiffPiece[] = [];
  let [out, into] = ['', ''];
  const flush = () => {
    if (out) result.push({ kind: 'out', text: out });
    if (into) result.push({ kind: 'in', text: into });
    [out, into] = ['', ''];
  };
  pieces.forEach(({ kind, text }, at) => {
    const isInside = at > 0 && at < pieces.length - 1;
    const isShort = text.trim().split(/\s+/).length <= 2;
    if (kind === 'same' && !(isInside && isShort)) {
      flush();
      result.push({ kind, text });
      return;
    }
    if (kind !== 'in') out += text;
    if (kind !== 'out') into += text;
  });
  flush();
  return result;
}

/** Compares two texts word by word, with the longest common part kept. */
export function diffWords(before: string, after: string): DiffPiece[] {
  const [a, b] = [before.match(/\s+|\S+/g) ?? [], after.match(/\s+|\S+/g) ?? []];
  const length = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      length[i]![j] =
        a[i] === b[j]
          ? length[i + 1]![j + 1]! + 1
          : Math.max(length[i + 1]![j]!, length[i]![j + 1]!);
    }
  }
  const pieces: DiffPiece[] = [];
  const add = (kind: DiffPiece['kind'], text: string) => {
    const last = pieces.at(-1);
    if (last?.kind === kind) last.text += text;
    else pieces.push({ kind, text });
  };
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    if (i < a.length && a[i] === b[j]) {
      add('same', a[i]!);
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && length[i + 1]![j]! >= length[i]![j + 1]!)) {
      add('out', a[i]!);
      i += 1;
    } else {
      add('in', b[j]!);
      j += 1;
    }
  }
  return joined(pieces);
}
