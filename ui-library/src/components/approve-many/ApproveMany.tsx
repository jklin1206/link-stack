'use client';
import { useState } from 'react';
import { BulkBar } from '../bulk-bar/BulkBar';
import { Notice } from '../notice/Notice';
import { Table, type TableColumn } from '../table/Table';
import './ApproveMany.css';

export type ApproveManyProps<Row> = {
  label: string;
  columns: TableColumn<Row>[];
  /** What waits. Take the approved ones out of it. */
  rows: Row[];
  idOf: (row: Row) => string;
  nameOf: (row: Row) => string;
  /** What the agent checked and found right. They are chosen at the start. */
  safe: string[];
  /** Why the others need a look, such as "2 have a price that changed". */
  rest?: string;
  onApprove: (ids: string[]) => void | Promise<void>;
  /** Puts them back. */
  onUndo: (ids: string[]) => void | Promise<void>;
  onOpen?: (id: string) => void;
};

export function ApproveMany<Row>({
  safe,
  rest,
  onApprove,
  onUndo,
  rows,
  idOf,
  ...table
}: ApproveManyProps<Row>) {
  const [chosen, setChosen] = useState(safe);
  const [last, setLast] = useState<string[]>();
  const waiting = chosen.filter((id) => rows.some((row) => idOf(row) === id));
  return (
    <div className="part-box part-approve-many">
      {last ? (
        <Notice
          tone="ok"
          title={`${last.length} approved.`}
          action={{
            label: 'Undo',
            onPress: async () => {
              await onUndo(last);
              setChosen(last);
              setLast(undefined);
            },
          }}
        />
      ) : (
        safe.length > 0 && (
          <Notice tone="busy" title={`The agent checked all of them. ${safe.length} are right.`}>
            {rest}
          </Notice>
        )
      )}
      <Table
        {...table}
        rows={rows}
        idOf={idOf}
        chosen={waiting}
        onChoose={setChosen}
        empty="Everything is approved."
      />
      <BulkBar
        count={waiting.length}
        onClear={() => setChosen([])}
        actions={[
          {
            label: `Approve ${waiting.length}`,
            onPress: async () => {
              await onApprove(waiting);
              setLast(waiting);
              setChosen([]);
            },
          },
        ]}
      />
    </div>
  );
}
