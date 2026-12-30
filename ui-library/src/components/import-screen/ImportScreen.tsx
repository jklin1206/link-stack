'use client';
import type { ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { Button, Status } from '../../base/Controls';
import { Stepper } from '../stepper/Stepper';
import { TopBar } from '../top-bar/TopBar';
import { useTasks } from '../../base/useTasks';
import './ImportScreen.css';

export type ImportScreenProps = {
  menu: AppFrameProps['menu'];
  title: string;
  steps: string[];
  /** The first is 0. */
  current: number;
  onBack?: (step: number) => void;
  /** What the step needs, such as `FileDrop`, `ImportMapping` or `Table`. */
  children: ReactNode;
  /** The main button. Leave it out when the step goes on by itself. */
  action?: { label: string; disabled?: boolean; onPress: () => void | Promise<void> };
  /** What the button will do, such as "38 rows are added. 2 are left out." */
  line?: string;
};

export function ImportScreen({
  menu,
  title,
  steps,
  current,
  onBack,
  children,
  action,
  line,
}: ImportScreenProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  return (
    <AppFrame menu={menu}>
      <TopBar title={title} />
      <div className="part-import">
        <Stepper steps={steps} current={current} {...(onBack && { onOpen: onBack })} />
        {children}
        {(action || line) && (
          <div className="part-foot">
            <Status problem={failure('go')}>{line}</Status>
            {action && (
              <Button
                once
                disabled={action.disabled}
                busy={isBusy('go')}
                onClick={() => run('go', action.onPress)}
              >
                {action.label}
              </Button>
            )}
          </div>
        )}
      </div>
    </AppFrame>
  );
}
