import { useState } from 'react';
import { SuggestField } from '../ui/SuggestField';

const seen = ['Barn owl', 'Blackcap', 'Goldfinch', 'Grey heron', 'Kingfisher', 'Reed warbler'];

export default function Example() {
  const [bird, setBird] = useState('');
  return (
    <SuggestField
      label="Bird"
      value={bird}
      onChange={setBird}
      suggestions={seen}
      placeholder="Such as barn owl"
      hint="A bird that is not in the list is fine."
    />
  );
}
