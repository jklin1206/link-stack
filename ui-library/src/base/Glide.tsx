import { Component, createRef, type ReactNode } from 'react';
import { fadeOut, glideRows, placesOf } from './motion';

type Props = {
  className?: string;
  label?: string | undefined;
  /** The keys in order. With them, an update that moves nothing measures nothing. */
  order?: string[];
  /** For the rows of a table. */
  isBody?: boolean;
  /** A new row fades in once the others have made room, so no two rows show in one place. */
  makesRoomFirst?: boolean;
  children: ReactNode;
};
type Before = {
  tops: Map<string, number>;
  nodes: { row: HTMLElement; top: number }[];
  focused: string | undefined;
};
const keyOf = (row: HTMLElement) => row.dataset.row!;
/** When a filter takes many rows, the list changes at once. */
const mostLeaving = 3;

export class Glide extends Component<Props, object, Before | null> {
  list = createRef<HTMLElement & HTMLUListElement & HTMLTableSectionElement>();

  rows() {
    return [...this.list.current!.children].filter(
      (row): row is HTMLElement => row instanceof HTMLElement && row.dataset.row !== undefined,
    );
  }

  override getSnapshotBeforeUpdate({ order: old }: Props): Before | null {
    const { order } = this.props;
    if (order && old?.length === order.length && order.every((key, at) => key === old[at])) {
      return null;
    }
    const rows = this.rows();
    const tops = placesOf(rows, keyOf);
    return {
      tops,
      nodes: rows.map((row) => ({ row, top: tops.get(keyOf(row))! })),
      focused: rows.find((row) => row.contains(document.activeElement))?.dataset.row,
    };
  }

  override componentDidUpdate(_props: Props, _state: object, before: Before | null) {
    if (!before) return;
    const { tops, nodes, focused } = before;
    const rows = this.rows();
    if (focused !== undefined && document.activeElement === document.body) {
      this.focusNearestRow(rows, focused, [...tops.keys()]);
    }
    const { isBody, makesRoomFirst } = this.props;
    const list = this.list.current!;
    glideRows(rows, tops, keyOf, {
      view: isBody ? list.closest('.part-scroll') : null,
      makesRoomFirst,
    });
    const left = nodes.filter(({ row }) => !row.isConnected);
    if (isBody || left.length > mostLeaving) return;
    for (const { row, top } of left) fadeOut(row, list, top);
  }

  focusNearestRow(rows: HTMLElement[], key: string, order: string[]) {
    const at = order.indexOf(key);
    const nearest = [...order.slice(at), ...order.slice(0, at).reverse()];
    for (const next of nearest) {
      const row = rows.find((candidate) => candidate.dataset.row === next);
      const button = [...(row?.querySelectorAll('button') ?? [])].at(-1);
      if (button) return button.focus({ preventScroll: true });
    }
  }

  override render() {
    if (this.props.isBody) return <tbody ref={this.list}>{this.props.children}</tbody>;
    return (
      <ul ref={this.list} className={this.props.className} aria-label={this.props.label}>
        {this.props.children}
      </ul>
    );
  }
}
