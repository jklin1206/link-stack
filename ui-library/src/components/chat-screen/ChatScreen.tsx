'use client';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { useState, type ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { ChatHistory, type ChatHistoryProps } from '../chat-history/ChatHistory';
import { Icon, Problem, Tag, type Tone } from '../../base/Controls';
import { Conversation, type ConversationProps } from '../conversation/Conversation';
import { IconButton } from '../icon-button/IconButton';
import type { IconName } from '../../base/icons';
import { InlineEdit } from '../inline-edit/InlineEdit';
import { Menu, type MenuEntry } from '../menu/Menu';
import { Message, type MessageProps } from '../message/Message';
import { useTasks } from '../../base/useTasks';
import './ChatScreen.css';

export type ChatStarter =
  | string
  | {
      title: string;
      /** What it gives, in a few words. */
      line?: string;
      icon?: IconName;
      /** What is sent. The title, when it is left out. */
      text?: string;
    };

export type ChatScreenProps = ConversationProps & {
  menu: AppFrameProps['menu'];
  message: Omit<MessageProps, 'sent'>;
  /** The question on an empty chat, such as "What should we work on?". */
  greeting: string;
  /** Three or four real jobs, one press each. */
  starters?: ChatStarter[];
  /** Past chats, in a column of their own. On a phone they are a view with a way back. */
  history?: ChatHistoryProps | undefined;
  /** The name of the chat on screen. */
  title?: string | undefined;
  onRename?: ((title: string) => void | Promise<void>) | undefined;
  /** Such as `{ label: 'Waiting for you', tone: 'you' }`. */
  status?: { label: string; tone: Tone } | undefined;
  /** What can be done with this chat, such as share and delete. */
  actions?: MenuEntry[] | undefined;
  /** Who to ask, chosen on an empty chat. */
  agents?:
    | {
        options: { value: string; label: string; line?: string; icon?: IconName }[];
        value: string;
        onChange: (value: string) => void;
      }
    | undefined;
};

function Agents({ agents }: { agents: NonNullable<ChatScreenProps['agents']> }) {
  const chosen = agents.options.find((option) => option.value === agents.value);
  return (
    <div className="part-agent-choice">
      <RadioGroup
        aria-label="Agent"
        value={agents.value}
        onValueChange={(value) => agents.onChange(String(value))}
      >
        {agents.options.map((option) => (
          <Radio.Root key={option.value} value={option.value}>
            <Icon name={option.icon ?? 'agent'} />
            <span>{option.label}</span>
          </Radio.Root>
        ))}
      </RadioGroup>
      {chosen?.line && <p>{chosen.line}</p>}
    </div>
  );
}

export function ChatScreen({
  menu,
  message,
  greeting,
  starters = [],
  history,
  title,
  onRename,
  status,
  actions,
  agents,
  turns,
  ...rest
}: ChatScreenProps) {
  const [showsHistory, setShowsHistory] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const isNew = turns.length === 0 && !rest.loading && !rest.problem;
  const hasHead = !!(history || (!isNew && (title || status || actions)));

  const head: ReactNode = hasHead && (
    <header data-empty={!isNew && (title || status || actions) ? undefined : ''}>
      {history && (
        <span className="part-to-chats">
          <IconButton icon="list" label="Past chats" onClick={() => setShowsHistory(true)} />
        </span>
      )}
      <div className="part-title">
        {!isNew && title && (
          <h2>
            {onRename ? <InlineEdit label="Chat name" value={title} onSave={onRename} /> : title}
          </h2>
        )}
        {!isNew && status && <Tag tone={status.tone}>{status.label}</Tag>}
      </div>
      {history?.onNew && !isNew && (
        <span className="part-to-chats">
          <IconButton icon="add" label="New chat" onClick={history.onNew} />
        </span>
      )}
      {!isNew && actions && actions.length > 0 && (
        <Menu
          align="end"
          items={actions}
          trigger={<IconButton icon="more" label="Chat actions" />}
        />
      )}
    </header>
  );

  const chat = (
    <div className="part-chat" data-new={isNew ? '' : undefined}>
      {head}
      {isNew ? (
        <>
          <h1>{greeting}</h1>
          {agents && <Agents agents={agents} />}
        </>
      ) : (
        <Conversation turns={turns} {...rest} />
      )}
      <Message {...message} />
      {failure('starter') && <Problem>{failure('starter')}</Problem>}
      {isNew && starters.length > 0 && (
        <ul
          className="part-starters"
          data-cards={starters.some((each) => typeof each !== 'string') ? '' : undefined}
        >
          {starters.map((starter) => {
            const each = typeof starter === 'string' ? { title: starter } : starter;
            return (
              <li key={each.title}>
                <button
                  type="button"
                  disabled={!!message.blocked || isBusy('starter')}
                  onClick={() => void run('starter', () => message.onSend(each.text ?? each.title))}
                >
                  {each.icon && <Icon name={each.icon} />}
                  <span>
                    <span>{each.title}</span>
                    {each.line && <span>{each.line}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <AppFrame menu={menu}>
      {history ? (
        <div className="part-box part-chat-screen">
          <div className="part-chat-layout" data-view={showsHistory ? 'history' : 'thread'}>
            <div className="part-chat-side">
              <button type="button" className="part-back" onClick={() => setShowsHistory(false)}>
                <Icon name="left" />
                Back to the chat
              </button>
              <ChatHistory
                {...history}
                onOpen={(id) => {
                  setShowsHistory(false);
                  history.onOpen(id);
                }}
                {...(history.onNew && {
                  onNew: () => {
                    setShowsHistory(false);
                    history.onNew!();
                  },
                })}
              />
            </div>
            <div className="part-chat-main">{chat}</div>
          </div>
        </div>
      ) : (
        chat
      )}
    </AppFrame>
  );
}
