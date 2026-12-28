import { useState } from 'react';
import { Gantt, type GanttTask } from '../ui/Gantt';

const plan: GanttTask[] = [
  { id: 'lift', name: 'Lift out', group: 'Yard', from: '2027-03-01', to: '2027-03-02', done: 1 },
  {
    id: 'hull',
    name: 'Strip the hull',
    group: 'Yard',
    from: '2027-03-03',
    to: '2027-03-12',
    done: 0.6,
    after: ['lift'],
  },
  {
    id: 'plank',
    name: 'Replace planks',
    group: 'Yard',
    from: '2027-03-15',
    to: '2027-03-26',
    after: ['hull'],
    tone: 2,
  },
  {
    id: 'sail',
    name: 'Cut new sails',
    group: 'Loft',
    from: '2027-03-08',
    to: '2027-03-24',
    done: 0.25,
    tone: 3,
  },
  {
    id: 'rig',
    name: 'Fit the rigging',
    group: 'Loft',
    from: '2027-03-22',
    to: '2027-04-02',
    after: ['sail'],
    tone: 3,
  },
  {
    id: 'launch',
    name: 'Back in the water',
    from: '2027-04-06',
    to: '2027-04-06',
    after: ['plank', 'rig'],
    milestone: true,
    tone: 6,
  },
];

export default function Example() {
  const [tasks, setTasks] = useState(plan);
  const [opened, setOpened] = useState('');
  return (
    <>
      <Gantt
        label="Refit of the Sea Thrift"
        tasks={tasks}
        today="2027-03-10"
        onOpen={(id) => setOpened(tasks.find((task) => task.id === id)!.name)}
        onMove={(id, to) =>
          setTasks((old) => old.map((task) => (task.id === id ? { ...task, ...to } : task)))
        }
      />
      {opened && <p>{opened} opens on its own page.</p>}
    </>
  );
}
