'use client';
import { Button } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { Skeleton } from '../skeleton/Skeleton';
import './PipelineChart.css';

export type PipelineStage = {
  id: string;
  name: string;
  /** The open amount in this stage. */
  amount: number;
  /** How many deals it holds. */
  count?: number;
};

export type PipelineChartProps = {
  /** What the chart shows, such as "Open by stage". */
  label: string;
  /** In the order of the work. */
  stages: PipelineStage[];
  currency?: string;
  /** Opens the deals of a stage. */
  onOpen?: (id: string) => void;
  /** A link to the deals of a stage. */
  hrefOf?: (id: string) => string;
  loading?: boolean;
  problem?: string;
  onRetry?: () => void;
};

export function PipelineChart({
  label,
  stages,
  currency = 'USD',
  onOpen,
  hrefOf,
  loading,
  problem,
  onRetry,
}: PipelineChartProps) {
  const total = stages.reduce((sum, stage) => sum + stage.amount, 0);
  const most = Math.max(1, ...stages.map((stage) => stage.amount));
  const Row = hrefOf ? 'a' : onOpen ? 'button' : 'div';
  const amounts = stages.map((stage) => stage.amount);
  // One stage with a large amount shortens them all, so the column reads as one.
  const isShort = amounts.some((amount) => amount >= 100_000);
  const written = format.alike(amounts, {
    style: 'currency',
    currency,
    ...(isShort && { notation: 'compact', maximumFractionDigits: 1 }),
  });
  return (
    <figure className="part-box part-pipeline" aria-label={label}>
      <figcaption>
        <span>{label}</span>
        {!loading && !problem && <strong>{format.money(total, currency)}</strong>}
      </figcaption>
      {problem ? (
        <EmptyState icon="warning" title={problem}>
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
        </EmptyState>
      ) : loading ? (
        <Skeleton shape="lines" count={4} label={`Loading ${label}`} />
      ) : !total ? (
        <EmptyState icon="chart" title={stages.length ? 'Nothing open' : 'No stages yet'} />
      ) : (
        <ul>
          {stages.map((stage) => (
            <li key={stage.id}>
              <Row
                className="part-row"
                {...(hrefOf ? { href: hrefOf(stage.id) } : onOpen && { type: 'button' as const })}
                {...(onOpen && { onClick: () => onOpen(stage.id) })}
              >
                <span className="part-name">
                  {stage.name}
                  {stage.count !== undefined && (
                    <span>{format.plural(stage.count, { one: '# deal', other: '# deals' })}</span>
                  )}
                </span>
                <span className="part-track" aria-hidden="true">
                  <span style={{ width: `${(stage.amount / most) * 100}%` }} />
                </span>
                <strong>{written(stage.amount)}</strong>
              </Row>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
