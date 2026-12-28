import { useState } from 'react';
import { IdeaList, type Idea } from '../ui/IdeaCard';

const planned = { id: 'planned', label: 'Planned', tone: 'busy' as const };
const start: Idea[] = [
  {
    id: 'offline',
    title: 'Work offline on site',
    text: 'Basements have no signal. Let the crew fill in a visit and send it later.',
    status: planned,
    category: 'Mobile app',
    votes: 214,
    voted: true,
    comments: 18,
    answered: true,
  },
  {
    id: 'sms',
    title: 'Text the customer when the technician is 20 minutes away',
    text: 'We call everyone by hand today.',
    category: 'Scheduling',
    votes: 96,
    comments: 7,
    isNew: true,
  },
  {
    id: 'sms-old',
    title: 'SMS arrival alerts',
    category: 'Scheduling',
    votes: 31,
    comments: 2,
    mergedInto: 'Text the customer when the technician is 20 minutes away',
  },
];

export default function Example() {
  const [ideas, setIdeas] = useState(start);
  const [selected, setSelected] = useState<string>();
  return (
    <IdeaList
      ideas={ideas}
      selected={selected}
      onOpen={setSelected}
      onVote={(id, voted) =>
        setIdeas((all) =>
          all.map((idea) =>
            idea.id === id ? { ...idea, voted, votes: idea.votes + (voted ? 1 : -1) } : idea,
          ),
        )
      }
    />
  );
}

export function Waiting() {
  return <IdeaList ideas={[]} loading onOpen={() => {}} onVote={() => {}} />;
}

export function Failed() {
  return (
    <IdeaList
      ideas={[]}
      problem="Ideas did not load."
      onRetry={() => {}}
      onOpen={() => {}}
      onVote={() => {}}
    />
  );
}
