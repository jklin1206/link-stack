'use client';
import { columnFigures } from '../../base/columnFigures';
import type { FigureKind } from '../../base/figure';
import { missing } from '../format/format';
import { useEdges } from '../../base/useEdges';
import '../../base/base.css';
import '../table/Table.css';
import './ReportTable.css';

/** A number for each column, by its id. `null` shows a dash. A column left out stays empty. */
export type ReportValues = Record<string, number | null>;

export type ReportTableProps = {
  /** The name of the table for screen readers, such as "Spend by supplier, December". */
  label: string;
  /** The heading over the names of the rows, such as "Supplier". */
  rowName: string;
  /** A `change` column holds shares, such as 0.08, and shows them as +8%. */
  /** In a narrow table, the `end` column stands beside the row's name: by default the first of money. */
  columns: { id: string; name: string; kind?: FigureKind; narrow?: 'end' }[];
  groups: {
    id: string;
    name: string;
    rows: { id: string; name: string; values: ReportValues }[];
    subtotal?: ReportValues;
  }[];
  /** The last row. The app adds it up, as it does each subtotal. */
  total?: ReportValues;
  currency?: string;
  empty?: string;
};

export function ReportTable({
  label,
  rowName,
  columns,
  groups,
  total,
  currency,
  empty = 'Nothing in this report.',
}: ReportTableProps) {
  const all = [
    ...groups.flatMap((group) => [...group.rows.map((row) => row.values), group.subtotal ?? {}]),
    total ?? {},
  ];
  const written = columns.map((column) =>
    columnFigures(
      all.map((values) => values[column.id]),
      column.kind ?? 'number',
      currency,
    ),
  );
  const decides =
    columns.find((column) => column.narrow === 'end') ??
    columns.find((column) => column.kind === 'money') ??
    columns[0];
  const box = useEdges();
  const cells = (values: ReportValues) =>
    columns.map((column, at) => {
      const value = values[column.id];
      const shown = value === undefined ? '' : written[at]!(value);
      const place = value === undefined ? 'off' : column === decides ? 'end' : 'fact';
      const isPlain = place === 'end' && column.kind === 'money';
      return (
        <td
          key={column.id}
          data-number=""
          data-narrow={place}
          data-label={isPlain ? undefined : column.name}
        >
          {shown === missing ? (
            <span className="part-unknown">
              <span aria-hidden="true">{missing}</span>
              <span className="part-hidden">No value</span>
            </span>
          ) : (
            shown
          )}
        </td>
      );
    });
  const isEmpty = groups.every((group) => group.rows.length === 0);
  return (
    <div className="part-panel part-table part-report">
      <div
        ref={box}
        className="part-scroll"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it.
        tabIndex={0}
        role="region"
        aria-label={label}
      >
        <table>
          <caption className="part-hidden">{label}</caption>
          <thead data-bare="">
            <tr>
              <th scope="col" data-pin="">
                {rowName}
              </th>
              {columns.map((column) => (
                <th key={column.id} scope="col" data-number="">
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          {!isEmpty &&
            groups.map((group) => (
              <tbody key={group.id}>
                <tr className="part-report-group">
                  <th scope="rowgroup" colSpan={columns.length + 1}>
                    <span>{group.name}</span>
                  </th>
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" data-pin="" data-narrow="name">
                      {row.name}
                    </th>
                    {cells(row.values)}
                  </tr>
                ))}
                {group.subtotal && (
                  <tr className="part-report-sub">
                    <th scope="row" data-pin="" data-narrow="name">
                      Subtotal<span className="part-hidden"> for {group.name}</span>
                    </th>
                    {cells(group.subtotal)}
                  </tr>
                )}
              </tbody>
            ))}
          {!isEmpty && total && (
            <tfoot>
              <tr>
                <th scope="row" data-pin="" data-narrow="name">
                  Total
                </th>
                {cells(total)}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {isEmpty && <div className="part-note">{empty}</div>}
    </div>
  );
}
