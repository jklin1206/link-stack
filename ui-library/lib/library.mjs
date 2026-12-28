/**
 * @typedef {'Screens' | 'Flows' | 'Blocks' | 'Controls'} Level
 * @typedef {{ id: string, name: string, file?: string, line: string, use: string, avoid: string, instead: string[], rules: string[], needs: string[], level: Level, group: string }} Part
 * @typedef {Record<string, string>} Files
 */

const alwaysCopied = [
  'ui/PartsProvider.tsx',
  'ui/clientLook.ts',
  'ui/Controls.tsx',
  'ui/useTasks.ts',
  'ui/credits.md',
];

/** @param {Files} files @returns {Part[]} */
export const partsOf = (files) =>
  Object.entries(JSON.parse(required(files, 'parts/order.json'))).flatMap(([level, groups]) =>
    Object.entries(groups).flatMap(([group, ids]) =>
      ids.map((/** @type {string} */ id) => ({
        ...JSON.parse(required(files, `parts/${id}.json`)),
        level,
        group,
      })),
    ),
  );

/** The component and its file. @param {Part} part */
export const componentOf = (part) =>
  part.file && part.file !== 'Controls'
    ? part.file
    : part.name.replace(/(?:^|[ -])(\w)/g, (_, letter) => letter.toUpperCase());
/** @param {Part} part */
const fileOf = (part) => {
  const name = part.file ?? componentOf(part);
  // A small first letter means helpers, not a component.
  return `ui/${name}.${/^[a-z]/.test(name) ? 'ts' : 'tsx'}`;
};

/** @param {Files} files @param {string} path */
function required(files, path) {
  const content = files[path];
  if (content === undefined) throw new Error(`The library has no file ${path}`);
  return content;
}

/** @param {Files} files @param {string[]} start */
function closure(files, start) {
  const found = new Set(start);
  for (const path of found) {
    for (const [, name = ''] of required(files, path).matchAll(/(?:from|import) '\.\/([^']+)'/g)) {
      const target = ['', '.tsx', '.ts'].map((end) => `ui/${name}${end}`).find((p) => p in files);
      if (!target) throw new Error(`${path} imports ./${name}, which the library does not have`);
      found.add(target);
    }
  }
  return [...found];
}

/** @param {Files} files @param {Part} part */
export const filesOf = (files, part) => closure(files, [fileOf(part), ...alwaysCopied]);

/** The packages, other than React, that these files import. @param {Files} files @param {string[]} paths */
export const packagesOf = (files, paths) => [
  ...new Set(
    paths
      .flatMap((path) => [...required(files, path).matchAll(/from '([^.'][^']*)'/g)])
      .map(([, name = '']) => name.split('/', name.startsWith('@') ? 2 : 1).join('/'))
      .filter((name) => name !== 'react'),
  ),
];

/** The parts inside this one. @param {Files} files @param {Part[]} parts @param {Part} part */
export function madeOf(files, parts, part) {
  const own = fileOf(part);
  const inside = closure(files, [own]);
  return parts.filter((other) => fileOf(other) !== own && inside.includes(fileOf(other)));
}

/** @param {Files} files @param {string[]} from */
function typesOf(files, from) {
  const types = new Map();
  for (const path of Object.keys(files).filter((name) => /^ui\/.*\.tsx?$/.test(name))) {
    const code = required(files, path);
    for (const { 0: head, 1: name, index } of code.matchAll(
      /(?:^\/\*\*.*\*\/\n)?^export type (\w+)(?:<\w+>)? =/gm,
    )) {
      let [end, depth] = [index + head.length, 0];
      while (depth > 0 || code[end] !== ';') {
        if (code[end] === '{') depth += 1;
        if (code[end] === '}') depth -= 1;
        end += 1;
      }
      types.set(name, { text: code.slice(index, end + 1), own: from.includes(path) });
    }
  }
  const shown = new Set([...types].filter(([, type]) => type.own).map(([name]) => name));
  for (const name of shown) {
    for (const [word] of types.get(name).text.matchAll(/\b[A-Z]\w+\b/g)) {
      if (types.has(word)) shown.add(word);
    }
  }
  return [...shown].map((name) => types.get(name).text).join('\n\n');
}

/** @param {Files} files @param {Part} part @param {string} command */
export function agentText(files, part, command) {
  const example = required(files, `parts/${part.id}.example.tsx`).replaceAll("'../ui/", "'./ui/");
  const packages = packagesOf(files, filesOf(files, part));
  return `${part.id}
${part.line}

use_when: ${part.use}
avoid_when: ${part.avoid}
${part.instead.length ? `instead: ${part.instead.join(', ')}\n` : ''}rules:
${part.rules.map((rule) => `  - ${rule}`).join('\n')}

copy_it: ${command} add ${part.id} --to src/ui
${part.level === 'Screens' ? 'page: Give body no margin. The screen fills the window, or its parent when that has a height.\n' : ''}${packages.length ? `packages: ${packages.join(' ')}\n` : ''}
props:
${typesOf(files, [fileOf(part)])}

example:
${example.trim()}
`;
}

/** @param {Files} files */
export const lookText = (files) => `look
A client's color, font and corners, dark mode, icons, and the small controls. Copied with every part.

example:
import { clientLook } from './ui/clientLook';
import { PartsProvider } from './ui/PartsProvider';

const look = clientLook({ accent: '#0b6e4f' });

<PartsProvider look={look} theme="light">
  <App />
</PartsProvider>

For the rest of the screen, use Button and Tag from './ui/Controls'. Colors are the variables in base.css.
To tell a person why a callback failed: throw new Failure('…'), from './ui/useTasks'.

props:
${typesOf(files, alwaysCopied)}
`;

const filler = new Set(
  'a an and are as at be but by can do does each every for from has have how i in into is it its let me my need needs of on one or our out show so some something that the their them then there they this to up us user users want we what when where which who will with you your screen page ui component app people person'.split(
    ' ',
  ),
);

/** @param {string} word */
const stem = (word) =>
  (word.length > 4 ? word.replace(/(ations?|ings?|ers?|ed|es|s|e)$/, '') : word.replace(/s$/, ''))
    .replace(/([^aeiou])\1$/, '$1')
    .replace(/i$/, 'y');
/** @param {string} text */
const rawWords = (text) =>
  (text.toLowerCase().match(/[a-z]+/g) ?? []).filter(
    (word) => word.length > 1 && !filler.has(word),
  );
/** @param {string} text */
const words = (text) => rawWords(text).map(stem);

/** True when one letter is wrong, missing, extra, or swapped with the next. @param {string} a @param {string} b */
function isOneSlip(a, b) {
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  const [x, y] = [a.slice(at), b.slice(at)];
  return (
    x.slice(1) === y.slice(1) ||
    x.slice(1) === y ||
    x === y.slice(1) ||
    (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
  );
}

/** Reads "datepicker" as two words, "invoi" as the start of one, and forgives one slip. @param {string} word @param {Set<string>} known */
function meant(word, known) {
  if (known.has(word) || [...known].some((other) => stem(other) === stem(word))) return [word];
  for (let at = 3; at <= word.length - 3; at += 1) {
    const both = [word.slice(0, at), word.slice(at)];
    if (both.every((half) => known.has(half))) return both;
  }
  const near =
    [...known].find((other) => word.length > 3 && other.startsWith(word)) ??
    [...known].find((other) => word.length > 4 && isOneSlip(word, other));
  return [near ?? word];
}

/** A whole screen saves the most work, so it wins when it fits about as well as a control. */
const levelWeight = { Screens: 1.3, Flows: 1.2, Blocks: 1.1, Controls: 1 };

/** `least` is the share of the words that must fit. @param {Part[]} parts @param {string} text */
export function find(parts, text, least = 0.4) {
  const known = new Set(
    parts.flatMap(({ name, needs, line, use }) => rawWords([name, ...needs, line, use].join(' '))),
  );
  const indexes = parts.map((part) => ({
    part,
    name: new Set(words(part.name)),
    needs: part.needs.map((need) => new Set(words(need))),
    strong: new Set(words(part.needs.join(' '))),
    weak: new Set(words([part.line, part.use].join(' '))),
  }));
  const asked = [
    ...new Set(
      rawWords(text)
        .flatMap((word) => meant(word, known))
        .map(stem),
    ),
  ];
  const rarities = asked.map((word) => {
    const spread = indexes.filter((at) => at.strong.has(word) || at.name.has(word)).length;
    return Math.log(1 + parts.length / Math.max(spread, 1));
  });
  const all = rarities.reduce((sum, rarity) => sum + rarity, 0);
  const scored = indexes.map(({ part, name, needs, strong, weak }) => {
    const fit = asked.reduce((sum, word, at) => {
      const weight = name.has(word) ? 1.25 : strong.has(word) ? 1 : weak.has(word) ? 0.5 : 0;
      return sum + weight * (rarities[at] ?? 0);
    }, 0);
    const sameNeed = Math.max(
      ...needs.map(
        (need) => asked.filter((word) => need.has(word)).length / new Set([...need, ...asked]).size,
      ),
    );
    return { part, fit: fit / all, score: fit * (1 + 0.4 * sameNeed) * levelWeight[part.level] };
  });
  const close = scored.filter(({ fit }) => fit > 0 && fit >= least);
  const best = Math.max(...close.map(({ score }) => score));
  return close
    .filter(({ score }) => score >= best * 0.6)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ part }) => part);
}
