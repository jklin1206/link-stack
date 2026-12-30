import { useState } from 'react';
import { Button } from '../../base/Controls';
import { FeedbackScreen } from './FeedbackScreen';
import type { Idea, IdeaStatus } from '../idea-list/IdeaCard';
import { Notifications } from '../notifications/Notifications';
import { PublicFrame } from '../public-frame/PublicFrame';

const review: IdeaStatus = { id: 'review', label: 'In review' };
const planned: IdeaStatus = { id: 'planned', label: 'Planned', tone: 'busy' };
const doing: IdeaStatus = { id: 'doing', label: 'In progress', tone: 'you' };
const shipped: IdeaStatus = { id: 'shipped', label: 'Shipped', tone: 'ok' };

const start: Idea[] = [
  {
    id: 'offline',
    title: 'Work offline on site',
    text: 'Basements and plant rooms have no signal. Let the crew fill in a visit and send it later.',
    status: doing,
    category: 'Mobile app',
    votes: 214,
    voted: true,
    comments: 18,
    created: '2026-09-04',
    answered: true,
  },
  {
    id: 'sms',
    title: 'Text the customer when the technician is 20 minutes away',
    text: 'The office calls every customer by hand today, and half do not pick up.',
    status: planned,
    category: 'Scheduling',
    votes: 163,
    comments: 12,
    created: '2026-10-11',
    answered: true,
  },
  {
    id: 'quotes',
    title: 'Turn a visit report into a quote',
    text: 'The parts and hours are written down already. Typing them again takes an evening.',
    status: planned,
    category: 'Billing',
    votes: 127,
    comments: 9,
    created: '2026-10-28',
  },
  {
    id: 'repeat',
    title: 'Visits that repeat every quarter',
    text: 'Boiler checks come back on the same date. We want to set them once.',
    status: shipped,
    category: 'Scheduling',
    votes: 118,
    comments: 24,
    created: '2026-06-19',
  },
  {
    id: 'stock',
    title: 'See what is in each van before sending someone',
    text: 'So we stop sending a second technician for a part the first one had.',
    status: review,
    category: 'Inventory',
    votes: 74,
    comments: 6,
    created: '2026-12-02',
    isNew: true,
  },
  {
    id: 'sign',
    title: 'Customer signs on the phone screen',
    text: 'A paper slip gets lost between the van and the office.',
    status: shipped,
    category: 'Mobile app',
    votes: 69,
    comments: 4,
    created: '2026-07-30',
  },
  {
    id: 'xero',
    title: 'Send paid invoices to Xero',
    text: 'Our bookkeeper copies them one by one on Fridays.',
    status: review,
    category: 'Billing',
    votes: 52,
    comments: 11,
    created: '2026-12-15',
    isNew: true,
  },
];

export default function Example() {
  const [ideas, setIdeas] = useState(start);
  const [open, setOpen] = useState<string>();
  const [place, setPlace] = useState('ideas');
  const [read, setRead] = useState(false);
  return (
    <PublicFrame
      brand={{ name: 'Fieldwise' }}
      places={[
        { id: 'ideas', label: 'Ideas' },
        { id: 'roadmap', label: 'Roadmap' },
        { id: 'changelog', label: 'Changelog' },
        { id: 'help', label: 'Help' },
      ]}
      current={place}
      onOpen={setPlace}
      accent="#0b6e4f"
      actions={
        <>
          <Notifications
            items={[
              {
                id: '1',
                who: 'Noor Haddad',
                text: 'Noor answered your idea “Work offline on site”.',
                time: '2 hours ago',
                unread: !read,
              },
              {
                id: '2',
                who: 'Fieldwise',
                text: '“Visits that repeat every quarter” has shipped.',
                time: 'Monday',
              },
            ]}
            onOpen={() => setRead(true)}
            onReadAll={() => setRead(true)}
          />
          <Button quiet>Sign in</Button>
        </>
      }
      footer={{
        line: '© 2026 Fieldwise',
        links: [{ label: 'Privacy' }, { label: 'Terms' }, { label: 'Status' }],
      }}
    >
      <FeedbackScreen
        title="Ideas"
        line="Tell us what slows your crew down. Vote for what you need most."
        ideas={ideas}
        statuses={[review, planned, doing, shipped]}
        categories={['Mobile app', 'Scheduling', 'Billing', 'Inventory']}
        selected={open}
        onOpen={setOpen}
        onVote={(id, voted) =>
          setIdeas((all) =>
            all.map((idea) =>
              idea.id === id ? { ...idea, voted, votes: idea.votes + (voted ? 1 : -1) } : idea,
            ),
          )
        }
        onPost={async ({ title, details, category }) => {
          await new Promise((done) => setTimeout(done, 300));
          setIdeas((all) => [
            {
              id: `new-${all.length}`,
              title,
              text: details,
              status: review,
              category,
              votes: 1,
              voted: true,
              comments: 0,
              created: '2026-12-25',
              isNew: true,
            },
            ...all,
          ]);
        }}
      />
    </PublicFrame>
  );
}
