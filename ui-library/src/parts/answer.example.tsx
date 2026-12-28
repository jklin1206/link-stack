import { Answer, Source } from '../ui/Answer';

export default function Example() {
  return (
    <Answer>
      Kestrel is the best choice. It arrives on December 28, three days before you need it.{' '}
      <Source name="Kestrel quote" title="Kestrel Tools" detail="40 at $38 each, 4 days" />{' '}
      Northline costs $160 less, but it would be four days late.{' '}
      <Source name="Northline quote" title="Northline" detail="40 at $34 each, 11 days" />
    </Answer>
  );
}
