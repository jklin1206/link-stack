import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import library from './library.json' with { type: 'json' };

const testBuild = {
  outDir: 'node_modules/.e2e',
  emptyOutDir: true,
  rolldownOptions: { input: ['index.html', 'test/states.html'] },
};

export default defineConfig(({ mode }) => ({
  build: mode === 'e2e' ? testBuild : {},
  plugins: [
    react(),
    { name: 'title', transformIndexHtml: (html) => html.replace('%NAME%', library.name) },
  ],
  define: {
    LIBRARY_COMMAND: JSON.stringify(
      `node ${fileURLToPath(new URL('bin/ui.mjs', import.meta.url))}`,
    ),
  },
}));
