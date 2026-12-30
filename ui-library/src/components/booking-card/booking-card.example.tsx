import { BookingCard } from './BookingCard';
import { Button } from '../../base/Controls';

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 12, width: '100%', maxWidth: 480 }}>
      <BookingCard
        day="2027-01-21"
        today="2027-01-14"
        time="10:30"
        minutes={60}
        title="Cut and finish"
        person="Ana Duarte"
        facts={['12 Harbor Street', '$68']}
        state={{ name: 'Confirmed', tone: 'ok' }}
      >
        <Button quiet>Change time</Button>
        <Button quiet>Cancel visit</Button>
      </BookingCard>
      <BookingCard
        day="2026-12-03"
        today="2027-01-14"
        time="15:00"
        minutes={45}
        title="Beard"
        person="Sam Weil"
        past
      >
        <Button quiet>Book again</Button>
      </BookingCard>
    </div>
  );
}
