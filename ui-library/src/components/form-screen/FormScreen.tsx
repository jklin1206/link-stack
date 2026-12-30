'use client';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { Button, Status } from '../../base/Controls';
import { focusField, FormProblems } from '../form-problems/FormProblems';
import { IconButton } from '../icon-button/IconButton';
import { TopBar } from '../top-bar/TopBar';
import { useTasks } from '../../base/useTasks';
import './FormScreen.css';

export type FormScreenProps = {
  menu: AppFrameProps['menu'];
  /** What it makes, such as "New order". */
  title: string;
  /** Leaves the form. The app asks first when something is typed. */
  onBack: () => void;
  /** Two to five. */
  sections: { title: string; line?: string; content: ReactNode }[];
  /** What is wrong now, by the `name` of each field. Show it at the field too, but only when `isTried`. */
  problems: { name: string; text: string }[];
  /** Runs on the first press of the button, so the fields can show their problems. */
  onTry: () => void;
  isTried: boolean;
  /**
   * Runs only when nothing is wrong. The fields wait until it ends. When the server refuses a field,
   * put it in `problems` and answer `false`: what is typed stays, and the focus goes to that field.
   */
  onSend: () => void | false | Promise<void | false>;
  /** A verb with what it makes, such as "Create order". */
  sendLabel: string;
};

export function FormScreen({
  menu,
  title,
  onBack,
  sections,
  problems,
  onTry,
  isTried,
  onSend,
  sendLabel,
}: FormScreenProps) {
  const [tries, setTries] = useState(0);
  /** A sent form starts fresh, so nothing in it remembers the old one. */
  const [round, setRound] = useState(0);
  const send = useRef<HTMLButtonElement>(null);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const form = useRef<HTMLFormElement>(null);
  const isRefused = useRef(false);
  const busy = isBusy('send');
  useEffect(() => {
    // The fields take no focus while they wait.
    if (!isRefused.current || busy) return;
    isRefused.current = false;
    if (problems[0]) focusField(form.current, problems[0].name);
  }, [busy, problems]);
  return (
    <AppFrame menu={menu}>
      <form
        ref={form}
        className="part-form-screen"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onTry();
          setTries(tries + 1);
          if (problems.length === 0) {
            send.current?.focus();
            let answer: void | false;
            void run(
              'send',
              async () => {
                answer = await onSend();
              },
              () => {
                if (answer === false) return void (isRefused.current = true);
                setRound(round + 1);
                setTries(0);
              },
            );
          }
        }}
      >
        <TopBar
          title={title}
          start={<IconButton icon="left" label="Back" disabled={isBusy('send')} onClick={onBack} />}
        />
        <FormProblems problems={isTried ? problems : []} tries={tries} />
        <Fragment key={round}>
          {sections.map((section) => (
            <section key={section.title} aria-label={section.title} inert={isBusy('send')}>
              <div>
                <h2>{section.title}</h2>
                {section.line && <p>{section.line}</p>}
              </div>
              <div>{section.content}</div>
            </section>
          ))}
        </Fragment>
        <div className="part-send">
          <Status problem={failure('send')}>{null}</Status>
          <Button quiet disabled={isBusy('send')} onClick={onBack}>
            Cancel
          </Button>
          <Button ref={send} type="submit" once busy={isBusy('send')}>
            {sendLabel}
          </Button>
        </div>
      </form>
    </AppFrame>
  );
}
