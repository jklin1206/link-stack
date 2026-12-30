import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { checkCode, classesOnParts } from './code.mjs';
import { checkStyles } from './styles.mjs';

/** @typedef {{ file: string, line: number, rule: string, sure: boolean, msg: string, snippet: string }} Finding */

const skipped = /^(node_modules|dist|build|out|coverage|public|\..*)$/;
const isTest = /\.(test|spec|stories|d)\.[jt]sx?$/;
const editedMsg =
  'This copy is not as in the library. Take the change back, or make it in the library and run add again with --force.';

/** @param {string} folder @returns {string[]} */
const filesIn = (folder) =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return skipped.test(entry.name) ? [] : filesIn(path);
    return entry.isFile() ? [path] : [];
  });

const blank = (/** @type {string} */ text) => text.replace(/[^\n]/g, ' ');
const withoutBlocks = (/** @type {string} */ text) => text.replace(/\/\*[\s\S]*?\*\//g, blank);
const withoutComments = (/** @type {string} */ text) =>
  withoutBlocks(text).replace(/(^|\s)\/\/.*$/gm, blank);
/** However an app sets its spaces, quotes and commas. @param {string} text */
const plain = (text) => text.replace(/[\s,;()]+/g, '').replaceAll('"', "'");

/** The lines that the library does not have, else the first that differs. @param {string[]} lines @param {string} source */
function changedLines(lines, source) {
  if (plain(lines.join('')) === plain(source)) return [];
  const theirs = source.split('\n').map(plain);
  const known = new Set(theirs);
  const ours = lines.map(plain);
  const added = ours.flatMap((line, at) => (known.has(line) ? [] : [at]));
  if (added.length) return added;
  return [
    Math.max(
      0,
      ours.findIndex((line, at) => line !== theirs[at]),
    ),
  ];
}

/** The folders with copied parts. @param {string[]} paths */
const homesIn = (paths) =>
  new Set(paths.filter((path) => basename(path) === 'PartsProvider.tsx').map(dirname));

/** The files of the app that `path` is in. @param {string} path @returns {string[]} */
function appAround(path) {
  if (existsSync(join(path, 'package.json'))) return filesIn(path);
  return dirname(path) === path ? [] : appAround(dirname(path));
}

/** The line of a place in a text, from 0. @param {string} text */
function lineFinder(text) {
  /** @type {number[]} */
  const starts = [0];
  for (let at = text.indexOf('\n'); at >= 0; at = text.indexOf('\n', at + 1)) starts.push(at + 1);
  return (/** @type {number} */ at) => {
    let low = 0;
    let high = starts.length;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((starts[middle] ?? 0) <= at) low = middle;
      else high = middle;
    }
    return low;
  };
}

const isStyle = (/** @type {string} */ path) => /\.s?css$/.test(path);
const isCode = (/** @type {string} */ path) => /\.[jt]sx?$/.test(path) && !isTest.test(path);

/**
 * What breaks a rule in an app that holds parts.
 * @param {string} target A folder, or one file.
 * @param {{ sources: Map<string, string>, partNames: Record<string, string> }} library The
 * code by file name, and the id of each control by its component.
 * @returns {{ holdsParts: boolean, files: number, findings: Finding[] }}
 */
export function check(target, { sources, partNames }) {
  const isFile = statSync(target).isFile();
  const paths = isFile ? [target] : filesIn(target);
  const inside = homesIn(paths);
  const around = inside.size ? paths : appAround(target);
  const homes = inside.size ? inside : homesIn(around);
  if (!homes.size) return { holdsParts: false, files: 0, findings: [] };

  const isCopy = (/** @type {string} */ path) =>
    homes.has(dirname(path)) && sources.has(basename(path));
  /** @param {string} from @returns {import('./code.mjs').IsPart} */
  const isPartFrom = (from) => (path) => {
    if (!sources.has(`${basename(path).replace(/\.[jt]sx?$/, '')}.tsx`)) return false;
    if (path.startsWith('.')) return homes.has(dirname(resolve(dirname(from), path)));
    return [...homes].some((home) => basename(home) === basename(dirname(path)));
  };
  const classes = new Set(
    around
      .filter((path) => isCode(path) && !isCopy(path))
      .flatMap((path) =>
        classesOnParts(withoutComments(readFileSync(path, 'utf8')), isPartFrom(path)),
      ),
  );
  /** @type {Finding[]} */
  const findings = [];
  const checked = paths.filter((path) => isCode(path) || isStyle(path));
  for (const path of checked) {
    const text = readFileSync(path, 'utf8');
    const lines = text.split('\n');
    const file = isFile ? basename(path) : relative(target, path);
    /** @param {number} at @param {string} rule @param {string} msg */
    const add = (at, rule, msg) => {
      const line = lines[at] ?? '';
      if ([line, lines[at - 1] ?? ''].some((each) => /part-ok: \S/.test(each))) return;
      const snippet = line.trim().slice(0, 100);
      findings.push({ file, line: at + 1, rule, sure: true, msg, snippet });
    };
    if (isCopy(path)) {
      const source = sources.get(basename(path)) ?? '';
      for (const at of changedLines(lines, source)) add(at, 'edited-part', editedMsg);
      continue;
    }
    const lineOf = lineFinder(text);
    /** @type {import('./styles.mjs').Report} */
    const report = (at, rule, msg) => add(lineOf(at), rule, msg);
    if (isStyle(path)) checkStyles(withoutBlocks(text), report, classes);
    else checkCode(withoutComments(text), report, partNames, isPartFrom(path));
  }
  return { holdsParts: true, files: checked.length, findings };
}
