'use client';
import { useState } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Problem, Tag } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './Comments.css';

export type Comment = {
  id: string;
  who: string;
  agent?: boolean;
  text: string;
  time: string;
  /** Beside the name, such as "Team". */
  badge?: string;
  replies?: Comment[];
};

export type CommentsProps = {
  comments: Comment[];
  /** Add the comment to the list. When it fails, the text stays. */
  onAdd: (text: string) => void | Promise<void>;
  /** Adds an answer to one comment. Without it, there is no "Reply". */
  onReply?: (id: string, text: string) => void | Promise<void>;
  placeholder?: string;
  /** Why this person cannot write, such as "Sign in to comment". */
  reason?: string;
};

function Write({
  label,
  onSend,
  onCancel,
  reason,
}: {
  label: string;
  onSend: (text: string) => void | Promise<void>;
  onCancel?: () => void;
  reason?: string | undefined;
}) {
  const [text, setText] = useState('');
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const send = () => {
    if (!text.trim() || reason !== undefined) return;
    void run(
      'add',
      () => onSend(text.trim()),
      () => {
        setText('');
        onCancel?.();
      },
    );
  };
  return (
    <div className="part-write">
      <textarea
        rows={1}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- The person pressed "Reply" to write here.
        autoFocus={Boolean(onCancel)}
        aria-label={label}
        placeholder={reason ?? label}
        value={text}
        readOnly={isBusy('add') || reason !== undefined}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !text) onCancel?.();
          if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
          event.preventDefault();
          send();
        }}
      />
      {onCancel && (
        <Button quiet onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button disabled={!text.trim()} busy={isBusy('add')} onClick={send}>
        {onCancel ? 'Reply' : 'Post'}
      </Button>
      {failure('add') && <Problem>{failure('add')}</Problem>}
    </div>
  );
}

function Said({ comment }: { comment: Comment }) {
  return (
    <>
      <Avatar name={comment.who} size="small" {...(comment.agent && { agent: true })} />
      <div>
        <strong>{comment.who}</strong> {comment.badge && <Tag tone="busy">{comment.badge}</Tag>}
        <span className="part-time">{comment.time}</span>
        <p>{comment.text}</p>
      </div>
    </>
  );
}

export function Comments({
  comments,
  onAdd,
  onReply,
  placeholder = 'Write a comment',
  reason,
}: CommentsProps) {
  const [replyTo, setReplyTo] = useState<string>();
  return (
    <div className="part-panel part-comments">
      <ul aria-label="Comments">
        {comments.map((comment) => (
          <li key={comment.id}>
            <Said comment={comment} />
            {comment.replies && comment.replies.length > 0 && (
              <ul aria-label={`Replies to ${comment.who}`}>
                {comment.replies.map((reply) => (
                  <li key={reply.id}>
                    <Said comment={reply} />
                  </li>
                ))}
              </ul>
            )}
            {onReply && reason === undefined && replyTo !== comment.id && (
              <button
                type="button"
                className="part-reply"
                aria-label={`Reply to ${comment.who}`}
                onClick={() => setReplyTo(comment.id)}
              >
                Reply
              </button>
            )}
            {onReply && replyTo === comment.id && (
              <Write
                label={`Reply to ${comment.who}`}
                onSend={(text) => onReply(comment.id, text)}
                onCancel={() => setReplyTo(undefined)}
              />
            )}
          </li>
        ))}
      </ul>
      <Write label={placeholder} onSend={onAdd} reason={reason} />
    </div>
  );
}
