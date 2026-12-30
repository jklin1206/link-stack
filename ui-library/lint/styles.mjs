import { colorWords } from './colors.mjs';
import { offScale } from './scales.mjs';

/** @typedef {(at: number, rule: string, msg: string) => void} Report */

export const rawColor = new RegExp(
  `#[\\da-f]{3,8}\\b|\\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\\(\\s*[\\d.]|(?<![\\w-])(?:${colorWords.join('|')})(?![\\w-])`,
  'i',
);
export const holdsColor = /color|background|border|shadow|fill|stroke|outline|decoration|filter/i;
export const restyledMsg =
  'Do not restyle a part. Set a variable with clientLook, or say what is missing.';
export const colorMsg =
  'Use a variable of the look, such as var(--part-mute). See patterns/look.rules.md.';

/** Where a part stands is up to the page. How it looks is not. */
export const placement =
  /^(grid-(area|column|row)|order$|(align|justify|place)-self$|flex($|-(grow|shrink|basis))|margin|width$|(min|max)-width$)/;

/** Each `name: value` of a style sheet, with the rules around it. @param {string} css */
function* stylesOf(css) {
  /** @type {string[]} */
  const around = [];
  let start = 0;
  let depth = 0;
  let quote = '';
  for (let at = 0; at < css.length; at++) {
    const letter = css[at] ?? '';
    if (quote) {
      if (letter === '\\') at++;
      else if (letter === quote) quote = '';
      continue;
    }
    if (letter === '"' || letter === "'") quote = letter;
    else if (letter === '(') depth++;
    else if (letter === ')') depth--;
    if (depth > 0 || !'{};'.includes(letter)) continue;
    const text = css.slice(start, at);
    if (letter === '{') around.push(text.trim());
    else {
      const [, space = '', name, value] = text.match(/^(\s*)([\w-]+)\s*:([\s\S]*)$/) ?? [];
      if (name && value) yield { name, value, at: start + space.length, around: [...around] };
      if (letter === '}') around.pop();
    }
    start = at + 1;
  }
}

/** Splits at the marks that stand outside of brackets. @param {string} text @param {RegExp} mark */
function splitAt(text, mark) {
  const found = [''];
  let depth = 0;
  for (const letter of text) {
    if ('(['.includes(letter)) depth++;
    else if (')]'.includes(letter)) depth--;
    if (depth === 0 && mark.test(letter)) found.push('');
    else found[found.length - 1] += letter;
  }
  return found.map((each) => each.trim()).filter(Boolean);
}

/** @param {string[]} above @param {string} rule */
const nest = (above, rule) =>
  above.flatMap((outer) =>
    splitAt(rule, /,/).map((each) =>
      each.includes('&') ? each.replaceAll('&', outer) : `${outer} ${each}`,
    ),
  );

/** What an app only has inside a part, because it uses no bare controls. */
const partElement =
  /^(button|input|select|textarea|dialog|table|thead|tbody|tfoot|tr|th|td)(?![\w-])/;
const partClass = /\.part-|\[class[*^~|]?=['"]?[^\]]*part-/;

/**
 * Whether a rule styles a part, or a bare element inside one. An app's own class inside a part is
 * the app's, and so is `part-panel`, the card around its own content.
 * @param {string[]} around
 * @param {Set<string>} classes The app's own classes that stand on a part.
 */
function stylesPart([first = '', ...inner], classes) {
  return inner.reduce(nest, splitAt(first, /,/)).some((selector) => {
    const plain = selector.replace(/:(has|not)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '');
    const steps = splitAt(plain, /[\s>+~]/).reverse();
    const last = steps[0] ?? '';
    const named = steps.find((step) => /[.#][\w-]|\[class/.test(step)) ?? '';
    return (
      [...named.matchAll(/\.([\w-]+)/g)].some(([, name = '']) => classes.has(name)) ||
      partClass.test(named.replace(/\.part-panel(?![\w-])/g, '')) ||
      (!!named && partElement.test(last))
    );
  });
}

/**
 * @param {string} css Without comments.
 * @param {Report} report
 * @param {Set<string>} classes The app's own classes that stand on a part.
 */
export function checkStyles(css, report, classes) {
  for (const { name, value, at, around } of stylesOf(css)) {
    if (around.some((rule) => /^@(media\s+print|font-face|property)/.test(rule))) continue;
    const rules = around.filter((rule) => !rule.startsWith('@'));
    const isVariable = name.startsWith('--');
    if (!isVariable && !placement.test(name) && stylesPart(rules, classes)) {
      report(at, 'restyled-part', restyledMsg);
    }
    if (!isVariable && holdsColor.test(name) && rawColor.test(value.replace(/url\([^)]*\)/g, '')))
      report(at, 'raw-color', colorMsg);
    for (const { size, scale, steps } of offScale(name, value))
      report(at, 'off-scale', `${size} is not a step for ${scale}: ${steps.join(' ')}.`);
    if (
      name === 'text-transform' &&
      value.includes('uppercase') &&
      !rules.at(-1)?.includes('::first-letter')
    )
      report(at, 'capitals', 'No label in capitals. Write it as it reads.');
  }
}
