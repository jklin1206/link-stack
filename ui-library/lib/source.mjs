import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const src = fileURLToPath(new URL('../src/', import.meta.url));

/** The code, examples and rules of every part, by their path in `src`. */
export const readSource = () =>
  Object.fromEntries(
    ['base', 'components'].flatMap((folder) =>
      readdirSync(join(src, folder), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => {
          const path = join(entry.parentPath, entry.name);
          return [relative(src, path).split(sep).join('/'), readFileSync(path, 'utf8')];
        }),
    ),
  );
