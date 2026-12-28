import { useState } from 'react';
import { AgentStatus } from '../ui/AgentStatus';

export default function Example() {
  const [isPaused, setPaused] = useState(false);
  return (
    <AgentStatus
      name="Invoices"
      state={isPaused ? 'paused' : 'working'}
      line={isPaused ? 'It goes on from invoice 42.' : 'Checking invoice 42 of 60.'}
      action={{ label: isPaused ? 'Continue' : 'Pause', onPress: () => setPaused(!isPaused) }}
    />
  );
}

export function WaitsForYou() {
  return (
    <AgentStatus
      name="Buying"
      state="waiting"
      line="Choose a carrier for Order 4021."
      action={{ label: 'Choose', onPress: () => {} }}
    />
  );
}

export function Failed() {
  return (
    <AgentStatus
      name="Stock"
      state="failed"
      line="It cannot sign in to the Reno system."
      action={{ label: 'Sign in', onPress: () => {} }}
    />
  );
}
