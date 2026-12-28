import { ChangePlan } from '../ui/ChangePlan';

const price: Record<string, number> = { start: 0, team: 40, company: 75 };

export default function Example() {
  return (
    <ChangePlan
      plans={[
        { id: 'start', name: 'Start', line: 'Free, for one person' },
        { id: 'team', name: 'Team', line: '$40 per person each month' },
        { id: 'company', name: 'Company', line: '$75 per person each month' },
      ]}
      current={{ plan: 'team', seats: 12 }}
      leastSeats={11}
      quote={({ plan, seats }) => {
        const before = price['team']! * 12;
        const after = price[plan]! * seats;
        const more = after - before;
        return {
          today: more > 0 ? more / 2 : 0,
          starts: more > 0 ? 'today' : 'Feb 1',
          next: { amount: after, date: 'Feb 1' },
          changes:
            plan === 'company'
              ? [{ text: 'Company sign-in' }, { text: 'A log of every change' }]
              : plan === 'start'
                ? [{ text: 'Shared rules', lost: true }]
                : [{ text: `${seats} seats` }],
        };
      }}
      onConfirm={() => new Promise<void>((done) => setTimeout(done, 600))}
      onClose={() => {}}
    />
  );
}
