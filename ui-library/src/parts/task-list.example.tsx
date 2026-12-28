import { useState } from 'react';
import { TaskList, type Task } from '../ui/TaskList';

const start: Task[] = [
  {
    id: '1',
    title: 'Send the data terms to legal',
    due: '2027-01-12',
    about: { label: 'Fern & Co renewal' },
    who: { name: 'Dana Reyes' },
  },
  { id: '2', title: 'Call Maya about the rollout', due: '2027-01-14T14:00', remind: true },
  { id: '3', title: 'Prepare the price sheet', due: '2027-01-18' },
  { id: '4', title: 'Ask for a case study' },
  { id: '5', title: 'Book the kickoff room', done: true },
];

export default function Example() {
  const [tasks, setTasks] = useState(start);
  return (
    <TaskList
      now="2027-01-14T10:00"
      tasks={tasks}
      onToggle={(id, done) =>
        setTasks((old) => old.map((each) => (each.id === id ? { ...each, done } : each)))
      }
      onAdd={(task) => setTasks((old) => [...old, { id: crypto.randomUUID(), ...task }])}
      onDue={(id, due) =>
        setTasks((old) => old.map((each) => (each.id === id ? { ...each, due } : each)))
      }
      onDelete={(id) => setTasks((old) => old.filter((each) => each.id !== id))}
    />
  );
}
