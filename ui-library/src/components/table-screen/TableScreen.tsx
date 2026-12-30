'use client';
import { useRef, useState, type ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { BulkBar, type BulkBarProps } from '../bulk-bar/BulkBar';
import { FilterBar, type FilterBarProps } from '../filter-bar/FilterBar';
import { Pagination, type PaginationProps } from '../pagination/Pagination';
import { Table, type TableProps } from '../table/Table';
import { TopBar } from '../top-bar/TopBar';

export type TableScreenProps<Row> = {
  menu: AppFrameProps['menu'];
  title: string;
  filters: FilterBarProps;
  table: TableProps<Row>;
  pages?: PaginationProps;
  /** The actions for the chosen rows. `ids` holds only rows on this page, never one that a filter hides. */
  bulk?: (ids: string[], isAll: boolean) => BulkBarProps['actions'];
  /** Offers every row that fits the filters, on all pages. `bulk` then gets `isAll`: act on the whole list, then empty `chosen`. */
  canChooseAll?: boolean;
  /** One record beside the list, such as a `Drawer` with `beside`. */
  aside?: ReactNode;
  /** One main button at most. */
  children?: ReactNode;
};

export function TableScreen<Row>({
  menu,
  title,
  filters,
  table,
  pages,
  bulk,
  canChooseAll,
  aside,
  children,
}: TableScreenProps<Row>) {
  const shown = new Set(table.rows.map(table.idOf));
  const total = pages?.total ?? 0;
  const list = JSON.stringify([filters.values, filters.search?.value, total]);
  const [allOf, setAllOf] = useState<string>();
  const isAll = allOf === list && Boolean(table.chosen?.length);
  if (allOf !== undefined && !isAll) setAllOf(undefined);
  const ids = isAll ? [...shown] : (table.chosen?.filter((id) => shown.has(id)) ?? []);
  const isPage = ids.length > 0 && ids.length === shown.size && total > shown.size;
  /** A change to one row ends "all", and leaves the rows on this page. */
  const choose = (next: string[]) => {
    setAllOf(undefined);
    table.onChoose?.(next);
  };
  const page = useRef<HTMLDivElement>(null);
  const by = [
    ...(filters.search?.value ? [`“${filters.search.value}”`] : []),
    ...filters.filters.flatMap(({ id, name, options }) => {
      const on = options.filter((option) => filters.values[id]?.includes(option.value));
      return on.length ? [`${name}: ${on.map((option) => option.label).join(' or ')}`] : [];
    }),
  ];
  const filtered = by.length
    ? {
        by: by.join(' and '),
        onClear: () => {
          filters.onChange({});
          filters.search?.onChange('');
        },
      }
    : undefined;
  return (
    <AppFrame menu={menu}>
      <TopBar title={title}>{children}</TopBar>
      <FilterBar {...filters} />
      <div ref={page}>
        <Table filtered={filtered} {...table} {...(isAll && { chosen: ids, onChoose: choose })} />
      </div>
      {pages && <Pagination {...pages} />}
      {bulk && (
        <BulkBar
          count={isAll ? total : ids.length}
          onClear={() => {
            table.onChoose?.([]);
            page.current?.querySelector<HTMLElement>('.part-scroll')?.focus();
          }}
          {...(canChooseAll &&
            isPage &&
            !isAll && { all: { total, onChoose: () => setAllOf(list) } })}
          actions={bulk(ids, isAll)}
        />
      )}
      {aside}
    </AppFrame>
  );
}
