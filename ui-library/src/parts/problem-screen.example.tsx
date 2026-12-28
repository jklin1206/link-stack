import { ProblemScreen } from '../ui/ProblemScreen';

export default function Example() {
  return (
    <ProblemScreen
      title="Order not found"
      line="It may be deleted, or the link is not complete."
      action={{ label: 'Open orders', onPress: () => {} }}
      other={{ label: 'Go back', onPress: () => {} }}
    />
  );
}

export function NoAccess() {
  return (
    <ProblemScreen
      title="Only buyers can open this"
      line="Dana Reyes can give you access."
      action={{ label: 'Ask Dana', onPress: () => {} }}
      other={{ label: 'Open home', onPress: () => {} }}
    />
  );
}

export function TheAppBroke() {
  return (
    <ProblemScreen
      title="The page stopped working"
      line="Your work is saved. Load the page again."
      action={{ label: 'Load again', onPress: () => {} }}
      code="Error 7F2A, 9:41"
    />
  );
}
