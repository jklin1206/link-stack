import { Button } from '../../base/Controls';
import { RecordHeader } from './RecordHeader';

export default function Example() {
  return (
    <RecordHeader
      title="Order 4021"
      status={{ text: 'Needs you', tone: 'you' }}
      facts={['Harbor Tooling', '$1,520', 'due Jan 21']}
      onBack={() => {}}
      backLabel="Back to orders"
      more={[
        { label: 'Copy link', icon: 'link', onPress: () => {} },
        { label: 'Print', onPress: () => {} },
        'line',
        { label: 'Cancel order', danger: true, onPress: () => {} },
      ]}
    >
      <Button>Send</Button>
    </RecordHeader>
  );
}
