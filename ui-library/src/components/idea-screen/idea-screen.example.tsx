import { useState } from 'react';
import type { Comment } from '../comments/Comments';
import { IdeaScreen } from './IdeaScreen';
import { PublicFrame } from '../public-frame/PublicFrame';
import { RelatedList } from '../related-list/RelatedList';

const doing = { id: 'doing', label: 'In progress', tone: 'you' as const };

const said: Comment[] = [
  {
    id: '1',
    who: 'Marta Lind',
    text: 'We lose about two visit reports a week to this. Photos matter most for us.',
    time: 'Oct 2',
    replies: [
      {
        id: '2',
        who: 'Noor Haddad',
        badge: 'Team',
        text: 'Photos are in the first version. They send when the phone is back online.',
        time: 'Oct 3',
      },
    ],
  },
  { id: '3', who: 'Devon Achebe', text: 'Will signatures work offline too?', time: 'Nov 19' },
];

export default function Example() {
  const [voted, setVoted] = useState(false);
  const [following, setFollowing] = useState(true);
  const [comments, setComments] = useState(said);
  const [place, setPlace] = useState('ideas');
  const [open, setOpen] = useState('offline');
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const go = (id: string) => {
    setDirection(id === 'offline' ? 'back' : 'forward');
    setOpen(id);
  };
  const add = (text: string): Comment => ({
    id: `new-${text}-${comments.length}`,
    who: 'You',
    text,
    time: 'Just now',
  });
  return (
    <PublicFrame
      brand={{ name: 'Fieldwise' }}
      places={[
        { id: 'ideas', label: 'Ideas' },
        { id: 'roadmap', label: 'Roadmap' },
        { id: 'changelog', label: 'Changelog' },
      ]}
      current={place}
      onOpen={setPlace}
      accent="#0b6e4f"
    >
      {open === 'photos' ? (
        <IdeaScreen
          direction={direction}
          back={{ label: 'Work offline on site', onPress: () => go('offline') }}
          idea={{
            id: 'photos',
            title: 'Draw on a photo of the fault',
            votes: 41,
            created: '2026-10-21',
          }}
          author={{ name: 'Jon Bell' }}
          story="An arrow on the photo says which valve is meant."
          history={[{ id: 'a', status: { id: 'review', label: 'In review' }, date: '2026-10-21' }]}
          onVote={() => {}}
        />
      ) : (
        <IdeaScreen
          direction={direction}
          commentNote="Comments are public. The 7 people who follow this get an email."
          aside={
            <RelatedList
              title="Related ideas"
              items={[
                {
                  id: 'photos',
                  name: 'Draw on a photo of the fault',
                  line: '41 votes',
                  icon: 'chat',
                  onOpen: () => go('photos'),
                },
              ]}
            />
          }
          back={{ label: 'All ideas', onPress: () => {} }}
          idea={{
            id: 'offline',
            title: 'Work offline on site',
            status: doing,
            category: 'Mobile app',
            votes: 214 + Number(voted),
            voted,
            created: '2026-09-04',
          }}
          author={{ name: 'Sam Okafor' }}
          story={
            'Half of our jobs are in basements and plant rooms with no signal. The app spins, and the technician writes the report on paper to type it in that evening.\n\nLet the crew open the day’s visits, fill them in and take photos with no connection. Send everything when the phone finds a network.'
          }
          answer={{
            who: 'Noor Haddad',
            role: 'Product lead',
            date: '2026-11-12',
            text: 'We are building this now. Visits, notes and photos come first, in February. Stock counts follow later.',
          }}
          history={[
            {
              id: 'c',
              status: doing,
              date: '2026-11-12',
              note: 'First version planned for February.',
            },
            {
              id: 'b',
              status: { id: 'planned', label: 'Planned', tone: 'busy' },
              date: '2026-10-03',
            },
            { id: 'a', status: { id: 'review', label: 'In review' }, date: '2026-09-04' },
          ]}
          comments={{
            comments,
            onAdd: (text) => setComments((old) => [...old, add(text)]),
            onReply: (id, text) =>
              setComments((old) =>
                old.map((each) =>
                  each.id === id
                    ? { ...each, replies: [...(each.replies ?? []), add(text)] }
                    : each,
                ),
              ),
          }}
          following={following}
          onFollow={setFollowing}
          followers={[
            { name: 'Marta Lind' },
            { name: 'Devon Achebe' },
            { name: 'Sam Okafor' },
            { name: 'Priya Nair' },
            { name: 'Jon Bell' },
            { name: 'Ana Ruiz' },
            { name: 'Theo Marsh' },
          ]}
          facts={[
            { name: 'Expected', value: 'February 2027' },
            { name: 'Category', value: 'Mobile app' },
            { name: 'Votes', value: 214 + Number(voted) },
          ]}
          onVote={(_, next) => setVoted(next)}
        />
      )}
    </PublicFrame>
  );
}
