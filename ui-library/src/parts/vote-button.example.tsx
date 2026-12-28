import { useState } from 'react';
import { VoteButton } from '../ui/VoteButton';

export default function Example() {
  const [voted, setVoted] = useState<Record<string, boolean>>({ row: true });
  const vote = (id: string) => (next: boolean) => setVoted((old) => ({ ...old, [id]: next }));
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center' }}>
      <VoteButton
        count={99 + Number(voted.stack ?? false)}
        voted={voted.stack ?? false}
        label="Dark mode"
        onVote={vote('stack')}
      />
      <VoteButton
        layout="row"
        count={40 + Number(voted.row)}
        voted={voted.row ?? false}
        label="CSV export"
        onVote={vote('row')}
      />
      <VoteButton
        layout="wide"
        count={214 + Number(voted.wide ?? false)}
        voted={voted.wide ?? false}
        label="Offline mode"
        onVote={vote('wide')}
      />
      <VoteButton
        count={12}
        voted={false}
        label="Zapier"
        reason="Sign in to vote"
        onVote={() => {}}
      />
    </div>
  );
}
