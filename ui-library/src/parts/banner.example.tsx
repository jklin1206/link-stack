import { Banner } from '../ui/Banner';

export default function Example() {
  return (
    <Banner action={{ label: 'Go live', onPress: () => {} }} onDismiss={() => {}}>
      You are in test mode. No order is really sent.
    </Banner>
  );
}

export function WhenSomethingIsDown() {
  return <Banner tone="bad">The bank is offline. Payments go out when it is back.</Banner>;
}
