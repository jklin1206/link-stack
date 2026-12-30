import { useState } from 'react';
import { Button } from '../../base/Controls';
import { Stepper } from './Stepper';

const steps = ['File', 'Columns', 'Check', 'Import'];

export default function Example() {
  const [step, setStep] = useState(1);
  return (
    <div style={{ display: 'grid', gap: 20, justifyItems: 'center', width: '100%' }}>
      <Stepper steps={steps} current={step} onOpen={setStep} />
      <Button disabled={step === steps.length} onClick={() => setStep(step + 1)}>
        Next
      </Button>
    </div>
  );
}
