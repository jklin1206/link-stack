import { useState } from 'react';
import { ChangelogArticle, ChangelogScreen, type ChangelogEntry } from './ChangelogScreen';
import { PublicFrame } from '../public-frame/PublicFrame';

const rows = ['Harbor Bakery · Boiler check', 'Elm Street Clinic · Filter change'];
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="420" font-family="system-ui" font-size="28" fill="#173a2f"><rect width="1200" height="420" fill="#e8f1ee"/><rect x="120" y="60" width="960" height="300" rx="20" fill="#fff"/><text x="160" y="122" font-weight="600">Quarterly visits</text>' +
    rows
      .map(
        (name, at) =>
          `<rect x="160" y="${160 + at * 88}" width="880" height="68" rx="12" fill="#f4f7f6"/><circle cx="198" cy="${194 + at * 88}" r="9" fill="#0b6e4f"/><text x="228" y="${204 + at * 88}">${name}</text><text x="1010" y="${204 + at * 88}" text-anchor="end" fill="#5b6f68">Mar ${3 + at * 6}</text>`,
      )
      .join('') +
    '</svg>',
)}`;

const entries: ChangelogEntry[] = [
  {
    id: 'repeat',
    date: '2026-12-09',
    title: 'Set a visit once, and it comes back every quarter',
    types: ['new'],
    text: (
      <p>
        Boiler checks, filter changes and safety tests now repeat by themselves. Pick how often, and
        the next one is booked when this one is done. Move one visit without moving the rest.
      </p>
    ),
    picture: { src: picture, alt: 'Two visits that repeat, with their next dates' },
    ideas: [{ id: 'repeat', title: 'Visits that repeat every quarter', votes: 118 }],
  },
  {
    id: 'faster',
    date: '2026-12-01',
    title: 'The day view opens twice as fast',
    types: ['better'],
    text: <p>Crews with more than 40 visits a day see the list in under a second.</p>,
  },
  {
    id: 'sign',
    date: '2026-11-18',
    title: 'Customers sign on the phone',
    types: ['new', 'fixed'],
    text: (
      <>
        <p>The signature goes on the visit report and into the email to the customer.</p>
        <ul>
          <li>Photos no longer turn sideways in the report.</li>
          <li>Times show in the zone of the job, not of the office.</li>
        </ul>
      </>
    ),
    ideas: [{ id: 'sign', title: 'Customer signs on the phone screen', votes: 69 }],
  },
];

const reactionsOf = (mine: string[], id: string) =>
  [
    { id: 'up', label: 'Useful', icon: 'thumbUp' as const, count: 24 },
    { id: 'love', label: 'Love it', icon: 'heart' as const, count: 11 },
    { id: 'spark', label: 'At last', icon: 'spark' as const, count: 3 },
  ].map((each) => {
    const on = mine.includes(`${id}-${each.id}`);
    return { ...each, mine: on, count: each.count + Number(on) };
  });

export default function Example() {
  const [mine, setMine] = useState<string[]>([]);
  const [open, setOpen] = useState<string>();
  const [place, setPlace] = useState('changelog');
  const all = entries.map((entry) => ({ ...entry, reactions: reactionsOf(mine, entry.id) }));
  const react = (entry: string, reaction: string, on: boolean) =>
    setMine((old) =>
      on ? [...old, `${entry}-${reaction}`] : old.filter((each) => each !== `${entry}-${reaction}`),
    );
  const at = all.findIndex((entry) => entry.id === open);
  return (
    <PublicFrame
      brand={{ name: 'Fieldwise' }}
      places={[
        { id: 'ideas', label: 'Ideas' },
        { id: 'roadmap', label: 'Roadmap' },
        { id: 'changelog', label: 'Changelog' },
      ]}
      current={place}
      onOpen={(id) => {
        setOpen(undefined);
        setPlace(id);
      }}
      accent="#0b6e4f"
    >
      {all[at] ? (
        <ChangelogArticle
          entry={all[at]}
          author="Noor Haddad"
          onBack={() => setOpen(undefined)}
          previous={all[at + 1]}
          next={all[at - 1]}
          onOpen={setOpen}
          onReact={react}
        />
      ) : (
        <ChangelogScreen
          line="New things and fixes in Fieldwise."
          entries={all}
          lastVisit="2026-11-30"
          onOpen={setOpen}
          onReact={react}
          onSubscribe={() => new Promise((done) => setTimeout(done, 300))}
        />
      )}
    </PublicFrame>
  );
}
