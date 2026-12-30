'use client';
import type { ReactNode } from 'react';
import { Conversation, type ConversationProps } from '../conversation/Conversation';
import { Message, type MessageProps } from '../message/Message';
import './AgentPanel.css';

export type AgentPanelProps = ConversationProps & {
  title?: string;
  message: Omit<MessageProps, 'sent'>;
  /** Goes at the top right, such as a menu of past chats. */
  actions?: ReactNode;
};

export function AgentPanel({ title = 'Agent', message, actions, ...rest }: AgentPanelProps) {
  return (
    <section className="part-box part-agent-panel" aria-label={title}>
      <div className="part-head">
        <strong>{title}</strong>
        {actions}
      </div>
      <Conversation {...rest} />
      <Message {...message} />
    </section>
  );
}
