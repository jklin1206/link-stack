import { useState } from 'react';
import { CheckoutSteps } from './CheckoutSteps';
import { RadioGroup } from '../radio-group/RadioGroup';
import { TextField } from '../text-field/TextField';

export default function Example() {
  const [step, setStep] = useState(0);
  const [size, setSize] = useState('small');
  const [street, setStreet] = useState('');
  const [isDone, setDone] = useState(false);
  return (
    <div style={{ width: '100%', height: 420 }}>
      <CheckoutSteps
        current={step}
        onStep={setStep}
        summary={[
          { label: 'Box', value: size === 'small' ? 'Small' : 'Large' },
          ...(street ? [{ label: 'To', value: street }] : []),
        ]}
        total={{ value: size === 'small' ? '$24' : '$39' }}
        done={isDone && <p role="status">Order placed.</p>}
        steps={[
          {
            id: 'box',
            title: 'Choose a box',
            content: (
              <RadioGroup
                label="Size"
                cards
                options={[
                  { value: 'small', label: 'Small', line: 'For one or two' },
                  { value: 'large', label: 'Large', line: 'For a family' },
                ]}
                value={size}
                onChange={setSize}
              />
            ),
          },
          {
            id: 'address',
            title: 'Where to?',
            action: 'Place order',
            reason: street ? undefined : 'Type the street first',
            onNext: () => {
              setDone(true);
              return false;
            },
            content: <TextField label="Street" value={street} onChange={setStreet} />,
          },
        ]}
      />
    </div>
  );
}
