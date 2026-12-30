import type { ComponentType } from 'react';
import {
  agentText,
  exampleOf,
  lookText,
  madeOf,
  partsOf,
  type Level,
  type Part,
} from '../../lib/library.mjs';

export type { Level, Part };

const sources = import.meta.glob<string>(['../base/*', '../components/**/*'], {
  eager: true,
  query: '?raw',
  import: 'default',
});
const examples = import.meta.glob<Record<string, ComponentType>>('../components/*/*.example.tsx', {
  eager: true,
});
const files = Object.fromEntries(
  Object.entries(sources).map(([path, text]) => [path.replace('../', ''), text]),
);

export const parts = partsOf(files);
export const levels = [...new Set(parts.map((part) => part.level))].map((level) => {
  const own = parts.filter((part) => part.level === level);
  const groups = [...new Set(own.map((part) => part.group))].map((name) => ({
    name,
    parts: own.filter((part) => part.group === name),
  }));
  return { level, parts: own, groups };
});
export const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-');

/** The default export of an example comes first. The others are its variants. */
export const examplesOf = (part: Part) => {
  const source = files[`components/${part.id}/${part.id}.example.tsx`]!;
  const placeOf = (key: string) => (key === 'default' ? -1 : source.indexOf(`function ${key}(`));
  return Object.entries(examples[`../components/${part.id}/${part.id}.example.tsx`]!)
    .sort(([a], [b]) => placeOf(a) - placeOf(b))
    .map(([key, Example]) => ({
      key,
      name:
        key === 'default' ? '' : key.replace(/(?!^)[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`),
      Example,
    }));
};
export const sourceOf = (part: Part) => exampleOf(files, part);
export const partsIn = (part: Part) => madeOf(files, parts, part);
export const partsWith = (part: Part) =>
  parts.filter((other) => other !== part && partsIn(other).includes(part));
export const textOf = (part: Part) => agentText(files, part, LIBRARY_COMMAND);
export const agentStart = `Before you build any interface, look for a finished part:
${LIBRARY_COMMAND} find "<what the user must do>"
It lists whole screens first. Read a part with "show <id>", copy it with "add <id> --to src/ui", and run "check src" at the end.
Every part: ${LIBRARY_COMMAND} list

${lookText(files)}`;
