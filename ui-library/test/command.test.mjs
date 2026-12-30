import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { flat, partsOf } from '../lib/library.mjs';
import { readSource, src } from '../lib/source.mjs';

const bin = fileURLToPath(new URL('../bin/ui.mjs', import.meta.url));
/** @type {string[]} */
const order = Object.values(
  JSON.parse(readFileSync(join(src, 'components/order.json'), 'utf8')),
).flatMap((groups) => Object.values(groups).flat());

/** @param {string[]} args */
const ui = (...args) => {
  const { status, stdout, stderr } = spawnSync('node', [bin, ...args], { encoding: 'utf8' });
  return { status, stdout, stderr };
};
const start = promisify(execFile);
/** Every part at once, a few at a time. @param {(id: string) => Promise<void>} act */
const forEachPart = async (act) => {
  const left = [...order];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let id = left.pop(); id; id = left.pop()) await act(id);
    }),
  );
};
/** @param {(folder: string) => void} act */
const inFolder = (act) => {
  const folder = mkdtempSync(join(tmpdir(), 'ui-'));
  try {
    act(folder);
  } finally {
    rmSync(folder, { recursive: true });
  }
};

test('every part has a complete record, and is in the order', () => {
  const folders = readdirSync(join(src, 'components'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name);
  assert.deepEqual(folders.sort(), [...order].sort());
  const known = Object.fromEntries(partsOf(readSource()).map((part) => [part.id, part]));
  for (const id of order) {
    for (const other of known[id]?.instead ?? [])
      assert.ok(order.includes(other), `${id} names ${other}`);
  }
});

for (const [need, id] of [
  ['approve invoices', 'queue-screen'],
  ['customer feedback board', 'feedback-screen'],
  ['public roadmap', 'roadmap-screen'],
  ['release notes page', 'changelog-screen'],
  ['overflowing row of buttons', 'edge-strip'],
  ['knowledge base home', 'help-screen'],
  ['was this article helpful', 'help-article'],
  ['upvote button', 'vote-button'],
  ['feature request list with votes', 'idea-list'],
  ['duplicate ideas while typing', 'idea-form'],
  ['single feature request with comments', 'idea-screen'],
  ['customer portal layout', 'public-frame'],
  ['bell with unread count', 'notifications'],
  ['emoji reactions on a post', 'reactions'],
  ['guided tour of new features', 'product-tour'],
  ['embeddable feedback widget', 'whats-new'],
  ['markdown editor with toolbar', 'text-editor'],
  ['top requests by revenue', 'ranked-list'],
  ['login page', 'sign-in-screen'],
  ['email and password form', 'sign-in-form'],
  ['mark a deal lost with a reason', 'board'],
  ['salon schedule with a column for each person', 'day-calendar'],
  ['free appointment times of a day', 'slot-picker'],
  ['next 14 days with full days', 'week-strip'],
  ['customers book a haircut online', 'booking-screen'],
  ['checkout with a sticky summary', 'checkout-steps'],
  ['treatment menu with duration and price', 'service-card'],
  ['my upcoming appointments', 'booking-card'],
  ['bottom navigation for mobile', 'tab-bar'],
  ['pipeline value by stage', 'pipeline-chart'],
  ['quota with forecast', 'target-bar'],
  ['busiest hours heatmap', 'heat-grid'],
  ['five star rating', 'rating'],
  ['customer review with reply', 'review'],
  ['set opening hours and vacation', 'hours-editor'],
  ['chart of spend over time', 'line-chart'],
  ['date picker', 'date-field'],
  ['confirm before deleting', 'confirm-dialog'],
  ['ai chat page', 'chat-screen'],
  ['render markdown from the model', 'markdown'],
  ['show the tool calls of the agent', 'tool-call'],
  ['list of past conversations', 'chat-history'],
  ['rename or delete a conversation', 'chat-history'],
  ['edit the values then approve', 'approval'],
  ['attach files to a prompt', 'message'],
  ['copy retry and thumbs up on an answer', 'conversation'],
  ['set a spending limit', 'usage-budget'],
  ['upload a csv and match the columns', 'import-screen'],
  ['dropdown with a few options', 'select'],
  ['approve all matching invoices at once', 'approve-many'],
  ['the agent is stuck and needs the user to choose', 'fix-problem'],
  ['which agents are running now', 'jobs-screen'],
  ['compare two suppliers side by side', 'compare-table'],
  ['profit and loss statement by category', 'report-table'],
  ['this month against last month', 'stat-compare'],
  ['who can access this', 'permission-table'],
  ['repeat every monday', 'schedule'],
  ['page not found', 'problem-screen'],
  ['dashboard with charts', 'dashboard-screen'],
  ['accept or reject each suggested edit', 'changes'],
  ['display the AI response with citations', 'answer'],
  ['prompt input with a send button', 'message'],
  ['datepicker', 'date-field'],
  ['calender', 'calendar'],
  ['kanban', 'board'],
  ['show which step the agent is on', 'run'],
  ['unsaved changes', 'save-bar'],
  ['list of errors at the top of a form', 'form-problems'],
  ['some rows failed', 'bulk-result'],
  ['show and hide columns', 'view-options'],
  ['last updated 5 minutes ago', 'time-ago'],
  ['ai filled in this form field', 'agent-field'],
  ['save my filters as a list view', 'view-tabs'],
  ['query builder with and or', 'condition-builder'],
  ['if this then that rule', 'automation'],
  ['edit the lines of a quote', 'line-items'],
  ['switch between companies', 'account-menu'],
  ['setup checklist for new customers', 'getting-started'],
  ['upgrade my subscription', 'plan-cards'],
  ['create an access token', 'access-keys'],
  ['connect an integration', 'connection-list'],
  ['pdf viewer', 'document-view'],
  ['tile with a screenshot that opens', 'picture-card'],
  ['wall of templates to browse', 'card-grid'],
  ['see a photo in full screen', 'picture-viewer'],
  ['deliveries by month', 'month-view'],
  ['plan where one job waits for another', 'gantt'],
  ['drag a bar to change its dates', 'gantt'],
  ['copy cells into excel from a huge list', 'data-grid'],
  ['mobile number from abroad', 'phone-field'],
  ['hex color input', 'color-field'],
  ['text box that suggests but takes anything', 'suggest-field'],
  ['peek at a person when I rest on their name', 'hover-card'],
  ['drag items to change their priority', 'sort-list'],
  ['resize two panels', 'split-view'],
  ['change views without a blank flash', 'swap'],
  ['write money and percent the same way everywhere', 'format'],
  ['drag rows into another order', 'sort-list'],
  ['type a date in words', 'date-field'],
  ['explain why a button is disabled', 'button'],
  ['freeze the first column', 'table'],
  ['page to create a new order', 'form-screen'],
  ['manage team members', 'people-screen'],
  ['invoices for my subscription', 'billing-screen'],
  ['printable invoice', 'invoice-document'],
  ['create an invoice', 'invoice-editor'],
  ['pay an invoice online', 'pay-screen'],
  ['credit card input', 'card-field'],
  ['invoice detail page', 'invoice-screen'],
  ['record a bank transfer', 'record-payment'],
  ['partial refund', 'refund-dialog'],
  ['who owes me money', 'money-overview'],
  ['pricing page', 'pricing-screen'],
  ['add more seats', 'change-plan'],
  ['cancel subscription', 'cancel-plan'],
  ['manage subscriptions', 'subscription-screen'],
  ['chase late invoices automatically', 'reminder-rules'],
  ['who changed this', 'audit-log'],
  ['webhook settings', 'webhooks'],
  ['registration page', 'sign-up-screen'],
  ['confirm my email', 'verify-email-screen'],
  ['authenticator app qr code', 'two-factor-screen'],
  ['accept an invite', 'accept-invite-screen'],
  ['team switcher', 'workspace-switcher'],
  ['quota bars', 'usage-list'],
  ['forgot my password', 'reset-password'],
  ['help desk ticket queue', 'inbox-screen'],
  ['customer conversation with internal notes', 'thread'],
  ['canned responses', 'reply-box'],
  ['customer info next to the conversation', 'person-panel'],
  ['assign to a teammate', 'assign-menu'],
  ['snooze until tomorrow', 'snooze-menu'],
  ['log a call in the crm', 'activity-composer'],
  ['contact timeline with filters', 'activity-timeline'],
  ['todo list with due dates', 'task-list'],
  ['keyboard shortcuts help', 'shortcuts-dialog'],
  ['edit fields in place', 'fact-list'],
  ['related contacts on a company', 'related-list'],
  ['add labels to a conversation', 'tag-picker'],
  ['change ticket status', 'status-menu'],
  ['set priority urgent or low', 'priority-mark'],
  ['shimmer over the words while the agent works', 'thinking'],
  ['big circle with percent for a running import', 'progress-ring'],
  ['new events slide into a live list', 'activity-feed'],
  ['digits that move when the total changes', 'rolling-number'],
  ['read tiny text with a magnifier', 'lens'],
  ['browse folders and files', 'tree'],
  ['loaded results appear softly', 'settle-in'],
  ['stack of faces with plus six', 'avatar-group'],
  ['show which systems send data into our app', 'source-flow'],
  ['dotted background on an empty page', 'empty-state'],
  ['toggle dark mode', 'theme-button'],
  ['blurred bottom edge when a list continues', 'scroll-box'],
  ['how far someone has read the agreement', 'reading-bar'],
  ['world map of warehouses', 'place-map'],
  ['watch a how to video', 'video-card'],
]) {
  test(`find: ${need}`, () =>
    assert.match(ui('find', need ?? '').stdout, new RegExp(`^${id}:`, 'm')));
}

test('no example loses a change that came in while it saved', () => {
  const stale = order.flatMap((id) => {
    const source = readFileSync(join(src, `components/${id}/${id}.example.tsx`), 'utf8');
    return [...source.matchAll(/await [^}]*?\bset([A-Z]\w*)\(\s*(?:\[\s*\.\.\.)?(\w+)\b/g)]
      .filter(([, name = '', used]) => name[0]?.toLowerCase() + name.slice(1) === used)
      .map(([, name]) => `${id}: after await, write set${name}((old) => …)`);
  });
  assert.deepEqual(stale, []);
});

test('find puts the page for people before the settings', () => {
  assert.match(ui('find', 'manage team members').stdout, /^people-screen:/);
});

test('find says so when nothing is close', () => {
  for (const need of ['teleport cargo to mars', 'play a violin']) {
    assert.match(ui('find', need).stdout, /^No part is close/, need);
  }
});

test('show has the logic, the props and an example that imports from the copied folder', async () => {
  await forEachPart(async (id) => {
    const { stdout } = await start('node', [bin, 'show', id]);
    for (const line of [
      'use_when:',
      'avoid_when:',
      'copy_it:',
      'props:',
      'export type',
      "'./ui/",
    ]) {
      assert.ok(stdout.includes(line), `${id} has no ${line}`);
    }
    const [, props = ''] = /props:\n([^]*)\nexample:/.exec(stdout) ?? [];
    assert.equal(props.split('{').length, props.split('}').length, `${id} props are cut off`);
  });
});

test('show look explains the client colors and the small controls', () => {
  const { stdout } = ui('show', 'look');
  for (const text of ['accent: string', 'theme?: Theme', 'ButtonProps', 'Failure']) {
    assert.ok(stdout.includes(text), text);
  }
});

test('add never replaces a file that the app changed', () => {
  inFolder((folder) => {
    assert.equal(ui('add', 'queue', '--to', folder).status, 0);
    assert.equal(ui('add', 'queue', 'run', '--to', folder).status, 0);
    writeFileSync(join(folder, 'Queue.css'), 'mine');
    const refused = ui('add', 'queue', 'changes', '--to', folder);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /Nothing was copied[^]*Queue\.css/);
    assert.ok(!readdirSync(folder).includes('Changes.tsx'));
    assert.equal(readFileSync(join(folder, 'Queue.css'), 'utf8'), 'mine');
    assert.equal(ui('add', 'queue', '--to', folder, '--force').status, 0);
    assert.notEqual(readFileSync(join(folder, 'Queue.css'), 'utf8'), 'mine');
  });
});

test('the look mixes its colors for the faces that base.css has', () => {
  const css = readFileSync(join(src, 'base/base.css'), 'utf8');
  const faces = [...css.matchAll(/--part-face: (#\w+);/g)].map(([, face]) => face);
  assert.deepEqual(faces, ['#fff', '#1f2024']);
  const look = readFileSync(join(src, 'base/clientLook.ts'), 'utf8');
  assert.match(look, /colors\('#ffffff', [^]*colors\('#1f2024', /);
});

test('every part builds in a clean app with an older TypeScript target', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const app = join(root, 'node_modules/.clean-app');
  rmSync(app, { recursive: true, force: true });
  assert.equal(ui('add', ...order, '--to', join(app, 'src/ui')).status, 0);
  for (const id of order) {
    const example = readFileSync(join(src, `components/${id}/${id}.example.tsx`), 'utf8');
    writeFileSync(join(app, `src/${id}.tsx`), flat(example, './ui/'));
  }
  writeFileSync(
    join(app, 'src/main.tsx'),
    `import { createRoot } from 'react-dom/client';
${order.map((id, at) => `import Part${at} from './${id}';`).join('\n')}
createRoot(document.body).render(<>${order.map((_, at) => `<Part${at} />`).join('')}</>);`,
  );
  writeFileSync(join(app, 'index.html'), '<script type="module" src="/src/main.tsx"></script>');
  writeFileSync(
    join(app, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        types: ['vite/client'],
        strict: true,
        noEmit: true,
        skipLibCheck: true,
      },
      include: ['src'],
    }),
  );
  for (const tool of [
    ['tsc', '-p', app],
    ['vite', 'build', app],
  ]) {
    const { status, stdout, stderr } = spawnSync('npx', tool, { cwd: root, encoding: 'utf8' });
    assert.equal(status, 0, stdout + stderr);
  }
});

test('add explains a folder that it cannot use', () => {
  inFolder((folder) => {
    const file = join(folder, 'file');
    writeFileSync(file, '');
    mkdirSync(join(folder, 'ui/Queue.tsx'), { recursive: true });
    for (const to of [file, join(file, 'ui'), join(folder, 'ui')]) {
      const { status, stderr } = ui('add', 'queue', '--to', to);
      assert.equal(status, 1);
      assert.match(stderr, /^Cannot copy to [^\n]+\n$/);
    }
  });
});

test('every part comes with what show look names', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'ui-'));
  try {
    await forEachPart(async (id) => {
      const own = join(folder, id);
      await start('node', [bin, 'add', id, '--to', own]);
      const copied = readdirSync(own);
      for (const name of ['PartsProvider.tsx', 'clientLook.ts', 'Controls.tsx', 'useTasks.ts']) {
        assert.ok(copied.includes(name), `${id} comes without ${name}`);
      }
    });
  } finally {
    rmSync(folder, { recursive: true });
  }
  assert.equal(ui('show', 'Look').status, 0);
});

test('wrong use says what to do', () => {
  assert.match(ui('add', 'queue').stderr, /--to src\/ui/);
  assert.match(ui('add', '--to', 'x').stderr, /Name the part/);
  assert.match(ui('show', 'tabel').stderr, /no part "tabel"\. See every part/);
  assert.match(ui('find').stderr, /Describe the need/);
  assert.match(ui('get', 'queue').stderr, /no command "get"/);
  assert.match(ui('list', '--nope').stderr, /--nope/);
  assert.match(ui().stdout, /Start with find/);
});
