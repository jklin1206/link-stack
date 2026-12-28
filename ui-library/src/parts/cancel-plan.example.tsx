import { CancelPlan } from '../ui/CancelPlan';

const wait = () => new Promise<void>((done) => setTimeout(done, 500));

export default function Example() {
  return (
    <CancelPlan
      plan="Team"
      ends="2027-02-01"
      lost={[
        'Automatic reminders for 23 open invoices',
        'Seats for 11 of your 12 people',
        'Your logo on invoices',
      ]}
      kept={['Every invoice, to read and download', 'Payments that are on their way']}
      pause={{ months: [1, 2, 3], onPause: wait }}
      onCancel={wait}
      onKeep={() => {}}
    />
  );
}
