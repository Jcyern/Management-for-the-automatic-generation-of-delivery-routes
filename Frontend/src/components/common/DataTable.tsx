import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import './DataTable.css';

/** Direction applied to a sortable column. */
export type SortDirection = 'asc' | 'desc';

/** Value types accepted by the default sorter. */
export type SortValue = string | number | Date | null | undefined;

/** Definition of one column rendered by `DataTable`. */
export interface DataTableColumn<T> {
  /** Stable identifier used for sorting state. */
  id: string;

  /** Visible header text. */
  header: string;

  /** Extracts the raw value used for sorting and default rendering. */
  accessor: (row: T) => SortValue;

  /** Optional custom cell renderer. */
  render?: (row: T) => ReactNode;

  /** Whether clicking the header should sort this column. Defaults to true. */
  sortable?: boolean;

  /** Optional sort strategy. Detected automatically when omitted. */
  sortType?: 'string' | 'number' | 'date';

  /** Horizontal alignment of the column cells. */
  align?: 'left' | 'center' | 'right';

  /** Extra class applied to body cells. */
  className?: string;

  /** Extra class applied to the header cell. */
  headerClassName?: string;
}

interface SortState {
  columnId: string;
  direction: SortDirection;
}

interface DataTableProps<T> {
  /** Column definitions in display order. */
  columns: ReadonlyArray<DataTableColumn<T>>;

  /** Rows to render. */
  data: ReadonlyArray<T>;

  /** Stable row key builder. Falls back to the row index. */
  getRowId?: (row: T, index: number) => string | number;

  /** Message shown when there are no rows. */
  emptyMessage?: string;

  /** Whether the table is waiting for data. */
  isLoading?: boolean;

  /** Initial sort applied before the user interacts. */
  initialSort?: SortState;

  /** Extra class applied to the table element. */
  className?: string;

  /** Accessible label describing the table. */
  ariaLabel?: string;
}

function normalizeValue(
  value: SortValue,
  sortType?: DataTableColumn<unknown>['sortType'],
): string | number {
  if (sortType === 'number') {
    return typeof value === 'number' ? value : Number(value ?? 0);
  }

  if (sortType === 'date') {
    if (value instanceof Date) return value.getTime();
    const timestamp = new Date(value ?? '').getTime();
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (value === null || value === undefined) return '';

  return String(value).toLocaleLowerCase('es');
}

function compareValues(
  left: SortValue,
  right: SortValue,
  sortType?: DataTableColumn<unknown>['sortType'],
): number {
  const leftValue = normalizeValue(left, sortType);
  const rightValue = normalizeValue(right, sortType);

  if (
    typeof leftValue === 'number' &&
    typeof rightValue === 'number'
  ) {
    return leftValue - rightValue;
  }

  return String(leftValue).localeCompare(String(rightValue), 'es', {
    numeric: true,
    sensitivity: 'base',
  });
}

function formatValue(value: SortValue): ReactNode {
  if (value === null || value === undefined || value === '') return '—';
  if (value instanceof Date) return value.toLocaleString('es-ES');
  return value;
}

function cellClassName<T>(column: DataTableColumn<T>): string {
  return [
    column.align ? `data-table-align-${column.align}` : '',
    column.className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
}

function SortIcon({ direction }: { direction: SortDirection | null }) {
  if (direction === 'asc') return <ArrowUp size={14} />;
  if (direction === 'desc') return <ArrowDown size={14} />;
  return <ChevronsUpDown size={14} />;
}

/**
 * Generic sortable table with stable keys and custom cell rendering.
 *
 * Strings, numbers and dates are detected automatically, but columns can
 * declare an explicit `sortType` when the raw value is ambiguous.
 */
export function DataTable<T>({
  columns,
  data,
  getRowId,
  emptyMessage = 'No hay datos disponibles.',
  isLoading = false,
  initialSort,
  className,
  ariaLabel,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | null>(
    initialSort ?? null,
  );

  const sortedData = useMemo(() => {
    if (!sort) return [...data];

    const column = columns.find(
      (candidate) => candidate.id === sort.columnId,
    );

    if (!column || column.sortable === false) return [...data];

    const factor = sort.direction === 'asc' ? 1 : -1;

    return [...data].sort(
      (left, right) =>
        compareValues(
          column.accessor(left),
          column.accessor(right),
          column.sortType,
        ) * factor,
    );
  }, [columns, data, sort]);

  const toggleSort = (columnId: string) => {
    setSort((current) => {
      if (current?.columnId === columnId) {
        return {
          columnId,
          direction: current.direction === 'asc' ? 'desc' : 'asc',
        };
      }

      return { columnId, direction: 'asc' };
    });
  };

  return (
    <div className="data-table-wrapper">
      <table
        className={`data-table ${className ?? ''}`.trim()}
        aria-label={ariaLabel}
      >
        <thead>
          <tr>
            {columns.map((column) => {
              const sortable = column.sortable !== false;
              const active = sort?.columnId === column.id;
              const ariaSort = active
                ? sort.direction === 'asc'
                  ? 'ascending'
                  : 'descending'
                : 'none';

              return (
                <th
                  key={column.id}
                  className={column.headerClassName}
                  aria-sort={sortable ? ariaSort : undefined}
                >
                  {sortable ? (
                    <button
                      type="button"
                      className={`data-table-sort-button ${
                        active ? 'data-table-sort-button--active' : ''
                      }`}
                      onClick={() => toggleSort(column.id)}
                    >
                      <span>{column.header}</span>
                      <SortIcon
                        direction={active ? sort.direction : null}
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {isLoading && (
            <tr>
              <td className="data-table-state" colSpan={columns.length}>
                Cargando datos...
              </td>
            </tr>
          )}

          {!isLoading && sortedData.length === 0 && (
            <tr>
              <td className="data-table-state" colSpan={columns.length}>
                {emptyMessage}
              </td>
            </tr>
          )}

          {!isLoading &&
            sortedData.map((row, index) => (
              <tr key={getRowId?.(row, index) ?? index}>
                {columns.map((column) => (
                  <td key={column.id} className={cellClassName(column)}>
                    {column.render
                      ? column.render(row)
                      : formatValue(column.accessor(row))}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
