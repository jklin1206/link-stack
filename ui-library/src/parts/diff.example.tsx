import { Diff } from '../ui/Diff';

export default function Example() {
  return (
    <Diff
      title="Email to Harbor"
      before="Hi, the order is late again. When will it finally come? We need it."
      after="Hi, Order 4021 is four days late. When will it come? We need it by Jan 21."
    />
  );
}
