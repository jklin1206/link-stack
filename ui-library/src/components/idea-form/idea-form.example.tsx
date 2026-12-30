import { useState } from 'react';
import type { Idea } from '../idea-list/IdeaCard';
import { IdeaForm } from './IdeaForm';

const ideas: Idea[] = [
  { id: 'offline', title: 'Work offline on site', votes: 214 },
  { id: 'sms', title: 'Text the customer before the technician arrives', votes: 96 },
  { id: 'photos', title: 'Add photos to a visit report', votes: 58 },
];

export default function Example() {
  const [voted, setVoted] = useState<string[]>([]);
  return (
    <IdeaForm
      ideas={ideas.map((idea) => ({
        ...idea,
        voted: voted.includes(idea.id),
        votes: idea.votes + Number(voted.includes(idea.id)),
      }))}
      categories={['Mobile app', 'Scheduling', 'Billing']}
      onVote={(id, next) =>
        setVoted((old) => (next ? [...old, id] : old.filter((each) => each !== id)))
      }
      onPost={() => new Promise((done) => setTimeout(done, 300))}
    />
  );
}
