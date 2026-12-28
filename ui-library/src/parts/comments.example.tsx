import { useState } from 'react';
import { Comments, type Comment } from '../ui/Comments';

const start: Comment[] = [
  { id: '1', who: 'Lee Park', text: 'Harbor was late last time too.', time: '9:02' },
  { id: '2', who: 'Dana Reyes', text: 'Then let us try Kestrel for this one.', time: '9:10' },
];

export default function Example() {
  const [comments, setComments] = useState(start);
  return (
    <Comments
      comments={comments}
      onAdd={(text) =>
        setComments([
          ...comments,
          { id: String(comments.length + 1), who: 'You', text, time: 'Now' },
        ])
      }
    />
  );
}
