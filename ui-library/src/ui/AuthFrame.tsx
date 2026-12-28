'use client';
import type { ReactNode } from 'react';
import './base.css';
import './AuthFrame.css';

export type AuthFrameProps = {
  /** The client's logo or name. */
  brand: ReactNode;
  /** A panel beside the form on a wide screen, such as what the product does. It goes away on a phone. */
  side?: ReactNode;
  /** Under the form, such as who to ask. */
  help?: ReactNode;
};

/** The page around every door to the app. */
export function AuthFrame({
  brand,
  side,
  help,
  children,
}: AuthFrameProps & { children: ReactNode }) {
  return (
    <main className="part-box part-auth" data-side={side ? '' : undefined}>
      <div className="part-auth-main">
        <div className="part-auth-brand">{brand}</div>
        <div className="part-auth-body">{children}</div>
        {help && <p className="part-auth-help">{help}</p>}
      </div>
      {side && <aside className="part-auth-side">{side}</aside>}
    </main>
  );
}
