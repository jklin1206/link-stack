'use client';
import { useRef, useState } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { EdgeStrip } from '../edge-strip/EdgeStrip';
import { Menu } from '../menu/Menu';
import { Popover } from '../popover/Popover';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import { format } from '../format/format';
import './ViewTabs.css';

export type ViewTabsProps = {
  /** The first one shows everything. `own` ones belong to the person, who can delete them. */
  views: { id: string; name: string; count?: number; own?: boolean }[];
  current: string;
  onOpen: (id: string) => void;
  /** The filters, order or columns differ from the saved view. */
  changed: boolean;
  /** Puts the changes in the view on screen. Only an `own` view offers it. */
  onUpdate: () => void | Promise<void>;
  /** Makes a new view of what is on screen, and opens it. */
  onSave: (name: string) => void | Promise<void>;
  onRemove: (id: string) => void | Promise<void>;
};

export function ViewTabs({
  views,
  current,
  onOpen,
  changed,
  onUpdate,
  onSave,
  onRemove,
}: ViewTabsProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const [isOpen, setOpen] = useState(false);
  const [name, setName] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const shown = views.find((view) => view.id === current);
  const isTaken = views.some((view) => view.name.toLowerCase() === name.trim().toLowerCase());
  const problem = isTaken ? 'You have a view with that name.' : failure('save');
  return (
    <div ref={root} className="part-box part-view-tabs" role="group" aria-label="Views">
      <EdgeStrip className="part-scroll">
        {views.map((view) => (
          <button
            key={view.id}
            type="button"
            aria-pressed={view.id === current}
            onClick={() => onOpen(view.id)}
          >
            {view.name}
            {view.count !== undefined && <span>{format.count(view.count)}</span>}
          </button>
        ))}
      </EdgeStrip>
      {shown?.own && (
        <Menu
          trigger={
            <button type="button" className="part-options" aria-label={`Options for ${shown.name}`}>
              <Icon name="more" />
            </button>
          }
          items={[
            {
              label: 'Delete view',
              icon: 'trash',
              danger: true,
              onPress: () =>
                void run(
                  'remove',
                  () => onRemove(shown.id),
                  () => root.current?.querySelector<HTMLElement>('button')?.focus(),
                ),
            },
          ]}
        />
      )}
      {changed && (
        <div className="part-changed">
          {shown?.own && (
            <Button quiet busy={isBusy('update')} onClick={() => run('update', onUpdate)}>
              Update view
            </Button>
          )}
          <Popover
            title="Save as a new view"
            align="end"
            open={isOpen}
            onOpenChange={setOpen}
            trigger={<Button quiet>Save as</Button>}
          >
            <form
              className="part-box part-view-name"
              onSubmit={(event) => {
                event.preventDefault();
                if (!name.trim() || isTaken) return;
                void run(
                  'save',
                  () => onSave(name.trim()),
                  () => {
                    setOpen(false);
                    setName('');
                  },
                );
              }}
            >
              <TextField label="Name" value={name} onChange={setName} problem={problem} />
              <Button type="submit" busy={isBusy('save')} disabled={!name.trim()}>
                Save view
              </Button>
            </form>
          </Popover>
        </div>
      )}
      {(failure('update') ?? failure('remove')) && (
        <Problem>{failure('update') ?? failure('remove')}</Problem>
      )}
    </div>
  );
}
