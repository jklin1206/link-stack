'use client';
import { Toast } from '@base-ui/react/toast';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { Button } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import '../../base/keyboard';
import { usePortal } from '../../base/portal';
import { Failure } from '../../base/useTasks';
import './Toaster.css';

/* The stack is adapted from Batuhan Karasakal's Skills (MIT). See credits.md. */
export type ToastMessage = {
  /** What happened to what, in the past tense, such as "Loaf order 18 packed". Never only "Packed". */
  text: string;
  /** The way back. The message then stays until the person closes it. */
  action?: { label: string; onPress: () => void };
  tone?: 'ok' | 'bad';
  /** The thing it is about, such as "order 18". A newer message about it takes the older one's place. */
  about?: string;
};
/** One message for work that takes a while. It changes in place when the work ends. */
export type ToastWork<Value> = {
  /** Such as "Sending 12 orders". */
  working: string;
  /** As in `ToastMessage`. */
  about?: string;
  done: (value: Value) => ToastMessage;
  /** Without it, the message is that of a `Failure`, or a plain one. */
  failed?: (error: unknown) => ToastMessage;
};

export type ToasterProps = {
  /** The app. Put `Toaster` around it once, inside `PartsProvider`. */
  children: ReactNode;
  /**
   * Where the person is, such as the address or the id of the open record. When it changes, the
   * messages of the old place go. One with a way back stays for at least 10 seconds.
   */
  place?: string | undefined;
};

/** `time` is how long it shows once it is in front. Without it, it stays. */
type Data = { tone?: 'ok' | 'bad' | undefined; count: number; time?: number };
/** Long enough to look up, and to read it at 55 ms a letter. */
const showFor = (text: string) => Math.min(10_000, Math.max(4000, 1800 + text.length * 55));
/** A failure stays half as long again. */
const failureShowsLonger = 1.5;

type Said = {
  text: string;
  tone: 'ok' | 'bad' | undefined;
  about: string | undefined;
  hasWayBack: boolean;
  isWork: boolean;
  count: number;
  at: number;
  /** The row the person acted in just before, such as the one just assigned. */
  row: Element | null;
};

/** What the person last pressed, outside of what floats. A menu closes, and its row stays. */
let acted: Element | null = null;
const note = ({ target }: Event) => {
  if (!(target instanceof Element) || target.closest('.part-popup, .part-toasts')) return;
  acted = target.closest('tr, li, [role="row"]');
};
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', note, true);
  document.addEventListener('keydown', note, true);
}
/** A taller row would leave a message nowhere to stand. */
const tallestRow = 200;
/** The messages that are there, the newest last. */
const Live = createContext<RefObject<Map<string, Said>> | null>(null);
const useLive = () => {
  const live = useContext(Live);
  if (!live) throw new Error('useToast needs a Toaster around it.');
  return live;
};
const wayBackStaysForMs = 10_000;
/** A message sent in the same step as the change of place belongs to the new place. */
const sameStepMs = 500;

const saidBy = (message: ToastMessage, count: number, isWork = false): Said => ({
  text: message.text,
  tone: message.tone,
  about: message.about,
  hasWayBack: !!message.action,
  isWork,
  count,
  at: performance.now(),
  row: acted,
});
/**
 * `const toast = useToast()`, then `toast({ text: 'Order sent' })`.
 * For work: `toast.during(send(), { working: 'Sending', done: () => ({ text: 'Sent' }) })`.
 */
export function useToast() {
  const { add, close, update } = Toast.useToastManager<Data>();
  const live = useLive();
  return useMemo(() => {
    const timeOf = ({ text, action, tone }: ToastMessage) =>
      action ? 0 : showFor(text) * (tone === 'bad' ? failureShowsLonger : 1);
    const contentOf = (message: ToastMessage, count: number, id: () => string) => {
      const { text, action, tone } = message;
      const time = timeOf(message);
      return {
        title: text,
        type: 'plain',
        data: { tone, count, time },
        timeout: time,
        // A failure is said at once, ahead of what is being read.
        priority: tone === 'bad' ? ('high' as const) : ('low' as const),
        actionProps: action && {
          children: action.label,
          onClick: () => {
            action.onPress();
            close(id());
          },
        },
      };
    };
    type Content = ReturnType<typeof contentOf> | Parameters<typeof add>[0];
    const change = (id: string, content: Content) => {
      const { actionProps, ...rest } = content;
      update(id, { ...rest, actionProps: actionProps || undefined } as Parameters<
        typeof update
      >[1]);
    };
    /** Shows it, in the place of the older one `same`. Returns its id. */
    const put = (content: (id: () => string) => Content, said: Said, same?: string) => {
      if (same !== undefined && same === [...live.current.keys()].at(-1)) {
        change(
          same,
          content(() => same),
        );
        live.current.set(same, said);
        return same;
      }
      // Behind others it would not be seen, so it comes to the front.
      if (same !== undefined) close(same);
      const { actionProps, ...rest } = content(() => id);
      const id: string = add({
        ...rest,
        ...(actionProps && { actionProps }),
        onClose: () => live.current.delete(id),
      });
      live.current.set(id, said);
      return id;
    };
    const sameAs = ({ text, tone, about, action }: ToastMessage) =>
      [...live.current].find(([, said]) =>
        about === undefined
          ? !action &&
            !said.hasWayBack &&
            said.about === undefined &&
            said.text === text &&
            said.tone === tone
          : said.about === about,
      );
    const show = (message: ToastMessage) => {
      const [same, old] = sameAs(message) ?? [];
      const count = old?.text === message.text && !old.isWork ? old.count + 1 : 1;
      put((id) => contentOf(message, count, id), saidBy(message, count), same);
    };
    const during = async <Value,>(work: Promise<Value>, messages: ToastWork<Value>) => {
      const { working, about } = messages;
      const start = { text: working, ...(about !== undefined && { about }) };
      const id = put(
        () => ({ title: working, type: 'loading', timeout: 0, data: { count: 1 } }),
        saidBy(start, 1, true),
        about === undefined ? undefined : sameAs(start)?.[0],
      );
      const end = (message: ToastMessage) => {
        // Closed by the person, or replaced by newer news about the same thing.
        if (live.current.get(id)?.isWork !== true) return;
        change(
          id,
          contentOf(message, 1, () => id),
        );
        live.current.set(id, saidBy({ ...start, ...message }, 1));
      };
      try {
        const value = await work;
        end(messages.done(value));
        return value;
      } catch (error) {
        const text = error instanceof Failure ? error.message : 'That did not work. Try again.';
        end({ tone: 'bad', ...(messages.failed?.(error) ?? { text }) });
        return undefined;
      }
    };
    return Object.assign(show, { during });
  }, [add, close, update, live]);
}

/** What a message never covers. */
const keepClearOf = [
  '[data-part-clear]',
  'h1',
  'h2',
  'button.part-button:not([data-quiet])',
  '.part-bulk',
  '.part-pagination',
  '.part-sent > p',
  '.part-thread-message:last-child .part-thread-bubble',
  '.part-tab-bar',
  '.part-drawer[data-side="bottom"]',
  ':is(.part-drawer, .part-dialog) :is(.part-head, .part-foot)',
].join();
const gap = 8;
/** What the two messages behind the front one show of themselves. */
const peeks = 24;

/** Moves the stack up, or to the top, so it covers nothing that the person needs. */
function keepClear(stack: HTMLElement, rows: Element[]) {
  const front = stack.querySelector<HTMLElement>('.part-toast:not([data-ending-style])');
  if (!front || stack.matches(':hover')) return;
  const height = front.offsetHeight + peeks;
  // The stack has no height of its own, so its top is the line its messages stand on.
  const base = stack.offsetTop;
  const [left, right] = [stack.offsetLeft, stack.offsetLeft + stack.offsetWidth];
  const about = rows.filter((row) => row.isConnected && row.clientHeight <= tallestRow);
  const taken = [...document.querySelectorAll(keepClearOf), ...about].flatMap((each) => {
    if (stack.contains(each) || each.closest('[aria-hidden="true"], [inert]')) return [];
    const box = each.getBoundingClientRect();
    const isInWay =
      box.height > 0 &&
      box.right > left &&
      box.left < right &&
      box.bottom > 0 &&
      box.top < innerHeight &&
      each.checkVisibility({ visibilityProperty: true });
    return isInWay ? [box] : [];
  });
  const hit = (line: number) =>
    taken.find((box) => box.top - gap < line && box.bottom + gap > line - height);
  let line = base;
  for (let box = hit(line); box; box = hit(line)) line = box.top - gap;
  if (line - height < gap) {
    line = gap + height;
    for (let box = hit(line); box; box = hit(line)) line = box.bottom + gap + height;
    if (line > base) line = base;
  }
  stack.style.translate = `0 ${Math.round(line - base)}px`;
}

function Toasts({ place }: { place: string | undefined }) {
  const { toasts, close, update } = Toast.useToastManager<Data>();
  const live = useLive();
  const first = useRef<HTMLDivElement>(null);
  const was = useRef(place);
  const hasAny = toasts.length > 0;

  useEffect(() => {
    if (was.current === place) return;
    was.current = place;
    for (const [id, said] of live.current) {
      const age = performance.now() - said.at;
      if (said.isWork || age < sameStepMs) continue;
      if (!said.hasWayBack || age >= wayBackStaysForMs) close(id);
      else setTimeout(() => live.current.get(id) === said && close(id), wayBackStaysForMs - age);
    }
  }, [place, close, live]);

  // Only the message in front is read, so only its time runs. One that was covered starts over.
  useEffect(() => {
    const [front, ...behind] = toasts.filter((toast) => toast.transitionStatus !== 'ending');
    if (front?.data?.time && !front.timeout) update(front.id, { timeout: front.data.time });
    for (const toast of behind) if (toast.timeout) update(toast.id, { timeout: 0 });
  }, [toasts, update]);

  useEffect(() => {
    const stack = first.current?.parentElement;
    if (!hasAny || !stack) return;
    const look = () =>
      keepClear(
        stack,
        [...live.current.values()].flatMap((said) => said.row ?? []),
      );
    look();
    // The page changes in many ways under a message, so it looks again while one is there.
    const timer = setInterval(look, 150);
    window.addEventListener('resize', look);
    window.addEventListener('scroll', look, true);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', look);
      window.removeEventListener('scroll', look, true);
    };
  }, [hasAny, live]);

  return (
    <>
      <div ref={first} hidden />
      {toasts.map((toast) => (
        <Toast.Root
          key={toast.id}
          toast={toast}
          swipeDirection={['down', 'right']}
          className="part-box part-toast"
          data-tone={toast.data?.tone}
        >
          <Toast.Content className="part-inside">
            {toast.type === 'loading' && <i aria-hidden="true" />}
            <Toast.Title className="part-text" render={<p />} />
            {(toast.data?.count ?? 1) > 1 && (
              <span key={toast.data?.count} className="part-times">
                <span aria-hidden="true">×{toast.data?.count}</span>
                <span className="part-hidden">{toast.data?.count} times</span>
              </span>
            )}
            {toast.actionProps && <Toast.Action render={<Button quiet />} />}
            <Toast.Close render={<IconButton icon="cross" label="Dismiss" />} />
          </Toast.Content>
        </Toast.Root>
      ))}
    </>
  );
}

export function Toaster({ children, place }: ToasterProps) {
  const portal = usePortal();
  const live = useRef(new Map<string, Said>());
  return (
    <Toast.Provider limit={3}>
      <Live value={live}>
        {children}
        <Toast.Portal container={portal}>
          <Toast.Viewport className="part-toasts">
            <Toasts place={place} />
          </Toast.Viewport>
        </Toast.Portal>
      </Live>
    </Toast.Provider>
  );
}
