import { offScale } from './scales.mjs';
import { colorMsg, holdsColor, placement, rawColor, restyledMsg } from './styles.mjs';

/** @typedef {import('./styles.mjs').Report} Report */

const partFor = {
  button: '`button` or `icon-button`',
  input: '`text-field`, `checkbox` or another field',
  select: '`select`',
  textarea: '`text-area`',
  table: '`table`',
  dialog: '`dialog`',
};
const otherNames = {
  Modal: 'dialog',
  Dropdown: 'menu',
  DropdownMenu: 'menu',
  Snackbar: 'toast',
  Toast: 'toast',
  Badge: 'tag',
  Chip: 'tag',
  Pill: 'tag',
  Sheet: 'drawer',
  Alert: 'notice',
  Input: 'text-field',
  Toggle: 'switch',
};
const isBox = /^(div|span|li|tr|td|p|section|article)$/;
const isUnseen = /\stype=["'{]*(hidden|file)\b|\shidden(?=[\s>/])|\saria-hidden=["'{]*true/;
const onlyStops = /\sonClick=\{[^}]*stopPropagation\(\);?\s*\}/;
const ownFormat =
  /\.toLocale(Date|Time)?String\(|\bnew Intl\.(Number|DateTime|List|RelativeTime)Format\(/g;
const component = /\b(?:function|const|class)\s+([A-Z]\w*)\s*(?=[(=:<]|extends)/g;
const inlineStyle = /([\w-]+)['"]?\s*:\s*('[^']*'|"[^"]*"|`[^`]*`|[^,}\n]+)/g;

/** A text in quotes, where a value stands. */
const quoted = /(?<=[=(,:[?+]\s*)(['"])(?:(?!\1)[^\\\n]|\\.)*\1/g;
const element = /(?<![`\w])<([A-Za-z]\w*)(?=[\s>/])/g;
/** What a value is held against, such as `tone === 'gray'`. */
const compared = /[!=]==?\s*(['"]).*?\1/g;
/** @param {string} key Such as `marginTop`. */
const cssName = (key) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** The end of a tag or a bracket, past the text and the brackets inside. @param {string} code @param {number} from */
function endOf(code, from) {
  let depth = 0;
  let quote = '';
  for (let at = from; at < code.length; at++) {
    const letter = code[at] ?? '';
    if (quote) {
      if (letter === '\\') at++;
      else if (letter === quote) quote = '';
    } else if (`"'\``.includes(letter)) quote = letter;
    else if ('{(['.includes(letter)) depth++;
    else if ('})]'.includes(letter)) depth--;
    else if (letter === '>' && depth === 0) return at + 1;
    if (depth < 0) return at;
  }
  return code.length;
}

/** @typedef {(path: string) => boolean} IsPart Whether an import brings a part. */

/** The parts that a file imports, by the name they have in it. @param {string} code @param {IsPart} isPart */
function partsUsed(code, isPart) {
  const found = new Set();
  const imports = /\bimport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g;
  for (const [, names = '', path = ''] of code.matchAll(imports)) {
    if (!isPart(path)) continue;
    for (const name of names.split(','))
      found.add(
        name
          .trim()
          .split(/\s+as\s+/)
          .pop(),
      );
  }
  return found;
}

/** The app's own classes that a file puts on a part. @param {string} code @param {IsPart} isPart */
export function classesOnParts(code, isPart) {
  const used = partsUsed(code, isPart);
  return [...code.matchAll(element)].flatMap(({ 1: tag = '', index }) => {
    if (!used.has(tag)) return [];
    const text = code.slice(index, endOf(code, index + 1));
    const names = text.match(/\sclassName=\{?["'`]([^"'`]*)/)?.[1] ?? '';
    return names.split(/\s+/).filter(Boolean);
  });
}

/** @param {string} source @param {Report} report @param {Set<string | undefined>} used */
function checkTags(source, report, used) {
  const code = source.replace(quoted, (text) => text.replaceAll('<', ' '));
  for (const { 1: tag = '', index } of code.matchAll(element)) {
    const text = code.slice(index, endOf(code, index + 1));
    const part = partFor[/** @type {keyof typeof partFor} */ (tag)];
    if (part && !isUnseen.test(text))
      report(index, 'raw-control', `Use ${part} in place of <${tag}>.`);
    if (isBox.test(tag) && /\sonClick=/.test(text) && !onlyStops.test(text))
      report(index, 'press-on-box', `A <${tag}> is not a button. Use \`button\`, or a link.`);
    const inline = used.has(tag) ? text.match(/\sstyle=\{\{([^]*?)\}\}/)?.[1] : '';
    const restyles = [...(inline ?? '').matchAll(inlineStyle)].some(
      ([, key = '']) => !key.startsWith('--') && !placement.test(cssName(key)),
    );
    if (restyles) report(index, 'restyled-part', restyledMsg);
    if (/\stabIndex=\{?["']?[1-9]/.test(text))
      report(index, 'tab-order', 'Tab follows the page. Move the element, and use 0 or -1.');
  }
}

/** @param {string} code @param {Report} report */
function checkInlineStyles(code, report) {
  for (const { 0: open, index } of code.matchAll(/\bstyle=\{\{/g)) {
    const from = index + open.length;
    const text = code.slice(from, endOf(code, from));
    for (const { 1: key = '', 2: value = '', index: at } of text.matchAll(inlineStyle)) {
      const name = cssName(key);
      if (name.startsWith('--')) continue;
      if (holdsColor.test(name) && rawColor.test(value.replace(compared, '')))
        report(from + at, 'raw-color', colorMsg);
      const size = /^-?[\d.]+$/.test(value.trim()) ? `${value.trim()}px` : value;
      for (const { size: wrong, scale, steps } of offScale(name, size))
        report(from + at, 'off-scale', `${wrong} is not a step for ${scale}: ${steps.join(' ')}.`);
    }
  }
  for (const { index } of code.matchAll(/-\[(#[\da-f]{3,8}\b|(rgb|hsl|oklch)a?\()/gi))
    report(index, 'raw-color', colorMsg);
}

/**
 * @param {string} code Without comments.
 * @param {Report} report
 * @param {Record<string, string>} partNames The id of each control by its component.
 * @param {IsPart} isPart
 */
export function checkCode(code, report, partNames, isPart) {
  const used = partsUsed(code, isPart);
  checkTags(code, report, used);
  checkInlineStyles(code, report);
  for (const { 0: call, index } of code.matchAll(ownFormat)) {
    const from = index + call.length;
    if (code.slice(from, endOf(code, from)).includes('timeZone')) continue;
    report(index, 'own-format', 'Use `format`. See patterns/words.rules.md.');
  }
  for (const { index } of code.matchAll(/\bwindow\.(alert|confirm|prompt)\(|(?<![\w.])alert\(/g))
    report(index, 'browser-box', 'Use `confirm-dialog` to ask, and `toast` or `notice` to tell.');
  /** @type {Record<string, string>} */
  const names = { ...otherNames, ...partNames };
  for (const { 1: name = '', index } of code.matchAll(component)) {
    const id = names[name];
    if (id && !new RegExp(`/${name}(\\.tsx)?['"]`).test(code))
      report(index, 'homemade-part', `The library has \`${id}\`. Use it, or say what is missing.`);
  }
}
