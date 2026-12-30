import { Button } from '../../base/Controls';
import { EmptyState } from './EmptyState';

export default function Example() {
  return (
    <EmptyState
      icon="package"
      title="No orders yet"
      line="Make the first one, or bring a list from a file."
    >
      <Button>New order</Button>
      <Button quiet>Import</Button>
    </EmptyState>
  );
}

export function AllDone() {
  return <EmptyState kind="done" title="Nothing needs you" line="The agent has the rest." />;
}

export function NothingMatches() {
  return (
    <EmptyState kind="no-match" title="No loaf matches “spelt”" line="Try fewer words.">
      <Button quiet>Clear the search</Button>
    </EmptyState>
  );
}

export function WithADrawing() {
  return (
    <EmptyState
      title="No boats in yet"
      line="Arrivals show here as they are booked."
      picture={
        <svg className="drawing" width="120" height="64" viewBox="0 0 120 64" aria-hidden="true">
          <path
            d="M22 40h76l-10 14H34zM60 8v32M60 10l26 24H60M56 16 38 34h18M8 58q8-5 16 0t16 0 16 0 16 0 16 0 16 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      }
    >
      <Button>Book a berth</Button>
    </EmptyState>
  );
}

export function WithDots() {
  return (
    <EmptyState dots title="No quotes yet" line="Send one in, or upload a file.">
      <Button>Upload a quote</Button>
    </EmptyState>
  );
}
