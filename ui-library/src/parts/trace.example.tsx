import { Trace } from '../ui/Trace';

export default function Example() {
  return (
    <Trace
      openAtStart
      summary="Checked stock at 3 sites"
      steps={[
        { id: '1', text: 'Read Order 4021', icon: 'file' },
        {
          id: '2',
          text: 'Looked up stock',
          icon: 'search',
          detail: 'Dayton: 0\nReno: 12\nTulsa: 40',
        },
        { id: '3', text: 'The Boise site did not answer', failed: true },
        { id: '4', text: 'Compared the freight cost', icon: 'truck' },
      ]}
    />
  );
}
