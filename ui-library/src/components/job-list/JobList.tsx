'use client';
import { Tag, type Tone } from '../../base/Controls';
import { Menu, type MenuEntry } from '../menu/Menu';
import { IconButton } from '../icon-button/IconButton';
import './JobList.css';

export type Job = {
  id: string;
  /** What it is for, in the person's words. */
  name: string;
  state: 'working' | 'waiting' | 'done' | 'failed' | 'stopped';
  /** The step it is on, or how it ended. */
  line: string;
  /** From 0 to 1, while it works. */
  progress?: number;
  time: string;
  actions?: MenuEntry[];
};

export type JobListProps = {
  label?: string;
  jobs: Job[];
  onOpen: (id: string) => void;
  empty?: string;
};

const say: Record<Job['state'], { text: string; tone: Tone }> = {
  working: { text: 'Working', tone: 'busy' },
  waiting: { text: 'Needs you', tone: 'you' },
  done: { text: 'Done', tone: 'ok' },
  failed: { text: 'Failed', tone: 'bad' },
  stopped: { text: 'Stopped', tone: 'plain' },
};

export function JobList({
  label = 'Agent jobs',
  jobs,
  onOpen,
  empty = 'No jobs yet.',
}: JobListProps) {
  return (
    <div className="part-panel part-jobs">
      {jobs.length === 0 && <p className="part-empty">{empty}</p>}
      <ul aria-label={label}>
        {jobs.map((job) => (
          <li key={job.id}>
            <button type="button" onClick={() => onOpen(job.id)}>
              {job.name}
            </button>
            <span className="part-line">{job.line}</span>
            <Tag tone={say[job.state].tone}>{say[job.state].text}</Tag>
            <span className="part-time">{job.time}</span>
            {job.actions && (
              <Menu
                align="end"
                trigger={<IconButton icon="more" label={`More for ${job.name}`} />}
                items={job.actions}
              />
            )}
            {job.state === 'working' && job.progress !== undefined && (
              <i style={{ width: `${job.progress * 100}%` }} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
