import { useEffect, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { BarChart } from '../src/components/bar-chart/BarChart';
import { NumberField } from '../src/components/number-field/NumberField';
import { Pagination } from '../src/components/pagination/Pagination';
import { Answer, Source } from '../src/components/answer/Answer';
import { Changes } from '../src/components/changes/Changes';
import { clientLook } from '../src/base/clientLook';
import { PartsProvider, type Theme } from '../src/base/PartsProvider';
import { Message } from '../src/components/message/Message';
import { Question } from '../src/components/question/Question';
import { Queue, type QueueItem } from '../src/components/queue/Queue';
import { SortList } from '../src/components/sort-list/SortList';
import { Run } from '../src/components/run/Run';
import { Failure } from '../src/base/useTasks';
import { gapStates } from './gapStates';
import { roundStates } from './roundStates';
import { partStates } from './partStates';
import { tableStates } from './tableStates';

const examples = import.meta.glob<{ default: ComponentType }>('../src/components/*/*.example.tsx', {
  eager: true,
});
const params = new URLSearchParams(location.search);
const long = 'Stainless hexagon socket countersunk screws with a very long catalog name, M8';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const useFailsOnce = () => {
  const [tries, setTries] = useState(0);
  return async (then: () => void) => {
    await wait(200);
    setTries(tries + 1);
    if (tries === 0) throw new Error('offline');
    then();
  };
};

const item = (id: string, name = id): QueueItem => ({
  id,
  name,
  status: 'Ready',
  tone: 'you',
  value: '$540',
  action: { label: 'Send' },
});

function FlakyQueue() {
  const [items, setItems] = useState(['one', 'two', 'three']);
  const [opened, setOpened] = useState('');
  const flaky = useFailsOnce();
  return (
    <>
      <Queue
        groups={[{ name: 'Your move', items: items.map((id) => item(id)) }]}
        onAction={(id) => flaky(() => setItems(items.filter((other) => other !== id)))}
        onOpen={setOpened}
      />
      <output>{opened}</output>
    </>
  );
}
function RemovingQueue() {
  const [items, setItems] = useState(['one', 'two', 'three']);
  return (
    <Queue
      groups={[{ name: 'Your move', items: items.map((id) => item(id)) }]}
      onAction={(id) => setItems(items.filter((other) => other !== id))}
    />
  );
}
function FlakyChanges() {
  const [applied, setApplied] = useState<string[]>();
  const flaky = useFailsOnce();
  return (
    <Changes
      changes={[
        { id: 'a', field: 'Supplier name', from: long, to: long.toUpperCase() },
        { id: 'b', field: 'Total', to: '$1,520' },
      ]}
      applied={applied}
      onApply={(ids) => flaky(() => setApplied(ids))}
      onDismiss={() => {
        throw new Failure('The supplier is locked by Ana.');
      }}
    />
  );
}
function FlakyQuestion() {
  const [answer, setAnswer] = useState<string>();
  const flaky = useFailsOnce();
  return (
    <Question
      question="Which one?"
      options={['x', 'y', 'z'].map((id) => ({ id, label: `${id} ${long}`, leadsTo: `Get ${id}` }))}
      answer={answer}
      onAnswer={(id) => flaky(() => setAnswer(id))}
    />
  );
}
function RenderingQuestion() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (count < 3) setTimeout(() => setCount(count + 1), 50);
  }, [count]);
  return (
    <>
      <Question
        question="Which one?"
        options={[{ id: 'x', label: 'X', leadsTo: 'Get X' }]}
        answer="x"
        onAnswer={() => {}}
        onChange={() => {}}
      />
      <output>{count}</output>
    </>
  );
}
function FlakyMessage() {
  const [sent, setSent] = useState<string>();
  const flaky = useFailsOnce();
  return (
    <Message
      placeholder="Ask"
      about={long}
      sent={sent}
      onSend={(text) => flaky(() => setSent(text))}
    />
  );
}
function NumberLimits() {
  const [seen, setSeen] = useState<(number | null)[]>([]);
  return (
    <>
      <NumberField
        label="Boxes"
        min={10}
        max={500}
        value={seen.at(-1) ?? null}
        onChange={(value) => setSeen([...seen, value])}
      />
      <output>{seen.slice(-2).map(String).join(' ')}</output>
    </>
  );
}
const step = (id: string) => ({ id, doing: `Doing ${id}`, done: `Did ${id}`, result: '3' });

const states: Record<string, ComponentType> = {
  'queue-empty': () => <Queue groups={[{ name: 'Your move', items: [] }]} onAction={() => {}} />,
  'queue-loading': () => <Queue groups={[]} onAction={() => {}} loading />,
  'queue-problem': () => (
    <Queue
      groups={[]}
      onAction={() => {}}
      problem={{ text: 'The orders did not load.', onRetry: () => {} }}
    />
  ),
  'queue-many': () => (
    <Queue
      groups={[
        {
          name: 'Your move',
          items: Array.from({ length: 300 }, (_, at) => ({
            ...item(`${at}`, `${long} ${at}`),
            status: 'Waiting on the supplier',
          })),
        },
      ]}
      onAction={() => {}}
    />
  ),
  'queue-flaky': FlakyQueue,
  'queue-removing': RemovingQueue,
  'run-failed': () => (
    <Run
      title={long}
      steps={['a', 'b', 'c'].map(step)}
      doneCount={1}
      state="failed"
      problem="The supplier site is closed. Try again after 8:00."
      onContinue={() => {}}
    />
  ),
  'run-early': () => (
    <Run
      title="Import"
      steps={[]}
      doneCount={0}
      state="failed"
      problem="No access to the mailbox."
    />
  ),
  'run-empty': () => <Run title="Import" steps={[]} doneCount={0} state="working" />,
  'run-one': () => <Run title="Import" steps={[step('a')]} doneCount={1} state="finished" />,
  'changes-empty': () => <Changes changes={[]} onApply={() => {}} />,
  'changes-flaky': FlakyChanges,
  'question-flaky': FlakyQuestion,
  'question-rerender': RenderingQuestion,
  'answer-writing': () => <Answer writing />,
  'answer-long': () => (
    <Answer>
      <p>
        {long} {long}{' '}
        <Source name={long} title={long} detail={long} href="https://example.com/quote" />
      </p>
      <p>
        Second. <Source name="Last quote" title="Last" detail="Line 4" />
      </p>
    </Answer>
  ),
  'message-flaky': FlakyMessage,
  'number-limits': NumberLimits,
  'sort-flaky': () => (
    <SortList
      label="Suppliers"
      items={['a', 'b', 'c'].map((id) => ({ id, label: `Supplier ${id}` }))}
      onMove={() => Promise.reject(new Failure('The list is locked.'))}
    />
  ),
  'page-past-end': () => <Pagination page={5} pageSize={10} total={10} onChange={() => {}} />,
  'bar-below-zero': () => (
    <BarChart
      title="Change"
      labels={['Jan', 'Feb', 'Mar']}
      series={[{ name: 'Orders', values: [-5, 3, -2] }]}
    />
  ),
};

const wanted = params.get('state');
const accent = params.get('accent');
const theme = (params.get('theme') ?? 'light') as Theme;
const shown: [string, ComponentType][] = [
  ...Object.entries(examples).map(([path, module]): [string, ComponentType] => [
    path.replace(/.*\/([\w-]+)\.example\.tsx$/, '$1'),
    module.default,
  ]),
  ...Object.entries(states),
  // Only by name, so the page with everything stays as it is.
  ...(wanted
    ? Object.entries({ ...tableStates, ...roundStates, ...gapStates, ...partStates })
    : []),
].filter(([name]) => !wanted || name === wanted);

createRoot(document.getElementById('root')!).render(
  <PartsProvider theme={theme} {...(accent && { look: clientLook({ accent, radius: 8 }) })}>
    {shown.map(([name, State]) => (
      <section
        key={name}
        data-state={name}
        style={{
          marginBottom: 40,
          background: 'var(--part-page)',
          ...(name.endsWith('-screen') && { height: 760 }),
        }}
      >
        <State />
      </section>
    ))}
  </PartsProvider>,
);
