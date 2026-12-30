/**
 * @typedef {'Screens' | 'Flows' | 'Blocks' | 'Controls'} Level
 * @typedef {{ id: string, name: string, file?: string, line: string, use: string, avoid: string, instead: string[], rules: string[], needs: string[], level: Level, group: string }} Part
 * @typedef {Record<string, string>} Files
 */

const alwaysCopied = [
  'base/PartsProvider.tsx',
  'base/clientLook.ts',
  'base/Controls.tsx',
  'base/useTasks.ts',
  'base/credits.md',
];
const nothingFits =
  'Stop and say so. Do not restyle this part, and do not build another version of it.';

/** A line of the head, which may stand in quotes. @param {string} value */
const plain = (value) => {
  if (value.startsWith('"')) return JSON.parse(value);
  return value.startsWith("'") ? value.slice(1, -1).replaceAll("''", "'") : value;
};

/** @param {string} list */
const items = (list) => [...list.matchAll(/^ *- (.+)$/gm)].map(([, item = '']) => plain(item));

/** Reads `<id>.rules.md`. @param {string} id @param {string} text */
function readRules(id, text) {
  const [, head = '', body = ''] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const field = (/** @type {string} */ name) =>
    plain(head.match(new RegExp(`^${name}: (.+)$`, 'm'))?.[1] ?? '');
  const under = (/** @type {string} */ title) =>
    (body.split(`## ${title}\n`)[1] ?? '').split(/^## /m)[0]?.trim() ?? '';
  const [avoid = '', instead = ''] = under("Don't use it for").split(/\n+Instead: /);
  const part = {
    id,
    name: field('name'),
    ...(field('file') && { file: field('file') }),
    line: field('summary'),
    use: under('Use it for'),
    avoid: avoid.trim(),
    instead: instead ? instead.split(', ') : [],
    rules: items(under('Rules')),
    needs: items(head.split(/^find:$/m)[1] ?? ''),
  };
  for (const [key, value] of Object.entries(part)) {
    if (key !== 'instead' && !value.length) throw new Error(`${id}.rules.md has no "${key}"`);
  }
  return part;
}

/** @param {Files} files @returns {Part[]} */
export const partsOf = (files) =>
  Object.entries(JSON.parse(required(files, 'components/order.json'))).flatMap(([level, groups]) =>
    Object.entries(groups).flatMap(([group, ids]) =>
      ids.map((/** @type {string} */ id) => ({
        ...readRules(id, required(files, `components/${id}/${id}.rules.md`)),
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
/** @param {Files} files @param {Part} part */
const fileOf = (files, part) => pathOf(files, part.file ?? componentOf(part));

/** @param {Files} files @param {string} path */
function required(files, path) {
  const content = files[path];
  if (content === undefined) throw new Error(`The library has no file ${path}`);
  return content;
}

/** @param {string} path */
const nameOf = (path) => path.slice(path.lastIndexOf('/') + 1);
/** The code by its file name. Each name is there once, because an app holds the files in one folder. @type {WeakMap<Files, Map<string, string>>} */
const held = new WeakMap();
/** @param {Files} files */
function indexOf(files) {
  const known = held.get(files);
  if (known) return known;
  const index = new Map();
  for (const path of Object.keys(files)) {
    if (!/^(base|components)\/.*\.(tsx?|css)$/.test(path) || path.endsWith('.example.tsx'))
      continue;
    if (index.has(nameOf(path))) throw new Error(`Two files are called ${nameOf(path)}`);
    index.set(nameOf(path), path);
  }
  held.set(files, index);
  return index;
}
/** The code of each file by its name, as an app holds it. @param {Files} files */
export const codeByName = (files) =>
  new Map([...indexOf(files)].map(([name, path]) => [name, flat(required(files, path))]));

/** @param {Files} files @param {string} name */
function pathOf(files, name) {
  const index = indexOf(files);
  const path = ['', '.tsx', '.ts'].map((end) => index.get(name + end)).find(Boolean);
  if (!path) throw new Error(`The library has no file for ${name}`);
  return path;
}

const ownImport = /((?:from|import) ')\.[^']*?([^'/]+)'/g;
/**
 * The code as an app holds it, with every file in one folder. An import takes one line again
 * when it fits, so a copy that an app has from before still matches.
 * @param {string} code @param {string} [folder]
 */
export const flat = (code, folder = './') =>
  code
    .replace(ownImport, `$1${folder}$2'`)
    .replace(/^import \{\n([^}]+)\} from '\.[^']+';$/gm, (long) => {
      const short = long.replace(/\n\s*/g, ' ').replace(', }', ' }');
      return short.length > 100 ? long : short;
    });

/** @param {Files} files @param {string[]} start */
function closure(files, start) {
  const found = new Set(start);
  for (const path of found) {
    for (const [, , name = ''] of required(files, path).matchAll(ownImport)) {
      found.add(pathOf(files, name));
    }
  }
  return [...found];
}

/** @param {Files} files @param {Part} part */
export const filesOf = (files, part) => closure(files, [fileOf(files, part), ...alwaysCopied]);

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
  const own = fileOf(files, part);
  const inside = closure(files, [own]);
  return parts.filter(
    (other) => fileOf(files, other) !== own && inside.includes(fileOf(files, other)),
  );
}

/** @param {Files} files @param {string[]} from */
function typesOf(files, from) {
  const types = new Map();
  const code = [...indexOf(files)].filter(([name]) => !name.endsWith('.css')).sort();
  for (const [, path] of code) {
    const text = required(files, path);
    for (const { 0: head, 1: name, index } of text.matchAll(
      /(?:^\/\*\*.*\*\/\n)?^export type (\w+)(?:<\w+>)? =/gm,
    )) {
      let [end, depth] = [index + head.length, 0];
      while (depth > 0 || text[end] !== ';') {
        if (text[end] === '{') depth += 1;
        if (text[end] === '}') depth -= 1;
        end += 1;
      }
      types.set(name, { text: text.slice(index, end + 1), own: from.includes(path) });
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

/** @param {Files} files @param {Part} part */
export const exampleOf = (files, part) =>
  flat(required(files, `components/${part.id}/${part.id}.example.tsx`), './ui/');

/** @param {Files} files @param {Part} part @param {string} command */
export function agentText(files, part, command) {
  const example = exampleOf(files, part);
  const packages = packagesOf(files, filesOf(files, part));
  return `${part.id}
${part.line}

use_when: ${part.use}
avoid_when: ${part.avoid}
${part.instead.length ? `instead: ${part.instead.join(', ')}\n` : ''}rules:
${part.rules.map((rule) => `  - ${rule}`).join('\n')}
nothing_fits: ${nothingFits}

copy_it: ${command} add ${part.id} --to src/ui
${part.level === 'Screens' ? 'page: Give body no margin. The screen fills the window, or its parent when that has a height.\n' : ''}${packages.length ? `packages: ${packages.join(' ')}\n` : ''}
props:
${typesOf(files, [fileOf(files, part)])}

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
