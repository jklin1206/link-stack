#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  agentText,
  componentOf,
  filesOf,
  find,
  lookText,
  packagesOf,
  partsOf,
} from '../lib/library.mjs';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const command = `node ${fileURLToPath(import.meta.url)}`;
const files = Object.fromEntries(
  ['ui', 'parts'].flatMap((folder) =>
    readdirSync(join(root, folder)).map((name) => [
      `${folder}/${name}`,
      readFileSync(join(root, folder, name), 'utf8'),
    ]),
  ),
);
const parts = partsOf(files);
const { name } = JSON.parse(readFileSync(join(root, '../library.json'), 'utf8'));
const { dependencies } = JSON.parse(readFileSync(join(root, '../package.json'), 'utf8'));

const help = `${name}: ${parts.length} screens, flows, blocks and controls for React, with the rules for when to use them.

  ${command} find "<what the user must do>"   the parts that fit
  ${command} list [level or group]            every part, or those in Screens, Flows, Blocks, Controls, Charts, …
  ${command} show <part>                      its rules, props and an example
  ${command} show look                        client colors, dark mode, icons, buttons and tags
  ${command} add <part...> --to <folder>      copy its code, and all it imports, into an app

Start with find: it puts whole screens first. Read the part with show before you add it.`;

/** @param {string} message @returns {never} */
function stop(message) {
  console.error(message);
  process.exit(1);
}

/** @param {import('../lib/library.mjs').Part[]} chosen */
const summary = (chosen) =>
  chosen
    .map(
      (p) =>
        `${p.id}: ${p.line}\n  level: ${p.level} / ${p.group}\n  use_when: ${p.use}\n  avoid_when: ${p.avoid}`,
    )
    .join('\n\n');

/** One line for each part, because the whole library is long. @param {string | undefined} within */
function list(within) {
  const asked = within?.toLowerCase();
  const chosen = parts.filter(
    ({ level, group }) => !asked || [level, group].some((each) => each.toLowerCase() === asked),
  );
  if (!chosen.length) {
    const names = [...new Set(parts.flatMap(({ level, group }) => [level, group]))];
    stop(`There is no level or group "${within}". Choose from: ${names.join(', ')}`);
  }
  let heading = '';
  return chosen
    .map((part) => {
      const place = `${part.level} / ${part.group}`;
      const top = place === heading ? '' : `${heading ? '\n' : ''}${place}\n`;
      heading = place;
      return `${top}  ${part.id}: ${part.line}`;
    })
    .join('\n');
}

/** @param {string} id */
const partNamed = (id) =>
  parts.find((part) => part.id === id.toLowerCase()) ??
  stop(`There is no part "${id}". See every part: ${command} list`);

/** @param {string[]} ids @param {string | undefined} to @param {boolean} force */
function add(ids, to, force) {
  if (!ids.length) stop('Name the part to add, such as: add queue --to src/ui');
  if (!to) stop('Say where to copy it, such as: --to src/ui');
  const folder = resolve(to);
  const chosen = ids.map(partNamed);
  const wanted = [...new Set(chosen.flatMap((part) => filesOf(files, part)))].map((path) => {
    const target = join(folder, basename(path));
    const now = existsSync(target) ? readFileSync(target, 'utf8') : undefined;
    return { target, now, content: files[path] ?? '' };
  });
  const changed = wanted.filter(({ now, content }) => now !== undefined && now !== content);
  if (changed.length && !force) {
    stop(
      `Nothing was copied. These files are in the app and differ from the library:\n${changed
        .map(({ target }) => `  ${relative('.', target)}`)
        .join('\n')}\nCompare them, then run it again with --force to replace them.`,
    );
  }
  mkdirSync(folder, { recursive: true });
  for (const { target, content } of wanted) writeFileSync(target, content);

  console.log(`Copied to ${relative('.', folder) || '.'}:`);
  for (const { target, now } of wanted) {
    console.log(`  ${basename(target)}${now === undefined ? '' : ' (was there)'}`);
  }
  const packages = packagesOf(files, [...new Set(chosen.flatMap((part) => filesOf(files, part)))]);
  console.log(
    packages.length
      ? `\nIt needs React 19 and:\n  npm i ${packages.map((each) => `${each}@${dependencies[each]}`).join(' ')}`
      : '\nIt needs only React 19.',
  );
  console.log('\nImport from the folder:');
  for (const part of chosen)
    console.log(
      `  import { ${componentOf(part)} } from './${basename(folder)}/${part.file ?? componentOf(part)}';`,
    );
  console.log(
    `\nClient colors, dark mode, buttons and tags: ${command} show look\nProps and an example: ${command} show ${chosen.map((part) => part.id).join(' ')}`,
  );
}

const { values, positionals } = (() => {
  try {
    return parseArgs({
      allowPositionals: true,
      options: { to: { type: 'string' }, force: { type: 'boolean', default: false } },
    });
  } catch (error) {
    return stop(`${error instanceof Error ? error.message : error}\n\n${help}`);
  }
})();
const [verb, ...rest] = positionals;

if (verb === 'list') console.log(list(rest[0]));
else if (verb === 'show') {
  if (!rest.length) stop('Name the part to show, such as: show queue');
  console.log(
    rest
      .map((id) =>
        id.toLowerCase() === 'look' ? lookText(files) : agentText(files, partNamed(id), command),
      )
      .join('\n---\n\n'),
  );
} else if (verb === 'add') {
  try {
    add(rest, values.to, values.force);
  } catch (error) {
    stop(`Cannot copy to ${values.to}: ${error instanceof Error ? error.message : error}`);
  }
} else if (verb === 'find') {
  const need = rest.join(' ');
  if (!need.trim()) stop('Describe the need, such as: find "approve many orders"');
  const found = find(parts, need);
  console.log(
    found.length
      ? `${summary(found)}\n\nCheck avoid_when first. Then: ${command} show ${found[0]?.id}`
      : `No part is close to "${need}". Every part:\n\n${list(undefined)}\n\nIf none fits, build it from the controls. Client colors, icons and buttons: ${command} show look`,
  );
} else if (verb === undefined || verb === 'help') console.log(help);
else stop(`There is no command "${verb}".\n\n${help}`);
