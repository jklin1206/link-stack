import { useState } from 'react';
import { HelpArticle } from '../help-article/HelpArticle';
import { HelpScreen, type HelpEntry, type HelpTopic } from './HelpScreen';
import { PublicFrame } from '../public-frame/PublicFrame';

const topics: HelpTopic[] = [
  { id: 'start', label: 'Getting started', line: 'Your crew and first week.', icon: 'home' },
  {
    id: 'schedule',
    label: 'Scheduling',
    line: 'Visits, repeats and time zones.',
    icon: 'calendar',
  },
  { id: 'billing', label: 'Billing', line: 'Quotes, invoices and payments.', icon: 'card' },
  { id: 'mobile', label: 'Mobile app', line: 'Signatures, photos and reports.', icon: 'image' },
];
const articles: HelpEntry[] = [
  {
    id: 'invite',
    topic: 'start',
    popular: true,
    title: 'Invite your technicians',
    excerpt: 'Add people by email or phone number and pick what they see.',
  },
  {
    id: 'repeat',
    topic: 'schedule',
    popular: true,
    title: 'Set up a repeating visit',
    excerpt: 'Weekly, quarterly or yearly, with one visit moved on its own.',
  },
  {
    id: 'invoice',
    topic: 'billing',
    popular: true,
    title: 'Send an invoice from a finished visit',
    excerpt: 'Parts and hours from the report become the lines of the invoice.',
  },
  {
    id: 'photos',
    topic: 'mobile',
    title: 'Add photos to a report',
    excerpt: 'Up to 20 photos for each visit.',
  },
  {
    id: 'zone',
    topic: 'schedule',
    title: 'Times across time zones',
    excerpt: 'Every visit shows in the zone of the job.',
  },
];

export default function Example() {
  const [open, setOpen] = useState<string>();
  const [place, setPlace] = useState('help');
  const article = articles.find((each) => each.id === open);
  return (
    <PublicFrame
      brand={{ name: 'Fieldwise' }}
      places={[
        { id: 'ideas', label: 'Ideas' },
        { id: 'changelog', label: 'Changelog' },
        { id: 'help', label: 'Help' },
      ]}
      current={place}
      onOpen={(id) => {
        setOpen(undefined);
        setPlace(id);
      }}
      accent="#0b6e4f"
    >
      {article ? (
        <HelpArticle
          title={article.title}
          line={article.excerpt}
          path={[{ label: 'Help center', onPress: () => setOpen(undefined) }]}
          onContact={() => {}}
          onRate={() => {}}
        >
          <p>{article.excerpt}</p>
        </HelpArticle>
      ) : (
        <HelpScreen
          topics={topics}
          articles={articles}
          onOpen={setOpen}
          onContact={() => {}}
          contactLine="The team answers within one working day."
        />
      )}
    </PublicFrame>
  );
}
