import { useState } from 'react';
import { ChoiceCards } from '../choice-cards/ChoiceCards';
import { MultiSelect } from '../multi-select/MultiSelect';
import { OnboardingScreen } from './OnboardingScreen';
import { TagField } from '../tag-field/TagField';

export default function Example() {
  const [source, setSource] = useState<string>();
  const [sites, setSites] = useState<string[]>([]);
  const [emails, setEmails] = useState<string[]>([]);
  return (
    <OnboardingScreen
      brand="Harbor Tooling"
      finishLabel="Open the app"
      onFinish={() => new Promise((done) => setTimeout(done, 700))}
      steps={[
        {
          name: 'Orders',
          title: 'Where do your orders come from?',
          line: 'The agent reads them there. It changes nothing.',
          ready: source !== undefined,
          content: (
            <ChoiceCards
              hideLabel
              label="Source"
              value={source}
              onChange={setSource}
              options={[
                { value: 'email', label: 'Email', line: 'It reads one shared mailbox.' },
                { value: 'files', label: 'Files', line: 'You drop them in.' },
                { value: 'system', label: 'Our own system', line: 'Someone sets it up with you.' },
              ]}
            />
          ),
        },
        {
          name: 'Sites',
          title: 'Which sites do you order for?',
          ready: sites.length > 0,
          content: (
            <MultiSelect
              label="Sites"
              values={sites}
              onChange={setSites}
              options={['Akron', 'Boise', 'Dayton', 'Reno', 'Tulsa'].map((name) => ({
                value: name,
                label: name,
              }))}
            />
          ),
        },
        {
          name: 'Team',
          title: 'Who works with you?',
          line: 'You can do this later.',
          optional: true,
          ready: emails.length > 0,
          content: (
            <TagField
              label="Emails"
              values={emails}
              onChange={setEmails}
              placeholder="name@company.com"
            />
          ),
        },
      ]}
    />
  );
}
