import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable, type DataTableColumn } from './DataTable';

interface TestRow {
  id: number;
  name: string;
  total: number;
  date: string;
}

const rows: TestRow[] = [
  { id: 1, name: 'Zeta', total: 3, date: '2026-03-15' },
  { id: 2, name: 'Alfa', total: 1, date: '2026-01-10' },
  { id: 3, name: 'Beta', total: 2, date: '2026-02-20' },
];

const columns: DataTableColumn<TestRow>[] = [
  { id: 'name', header: 'Nombre', accessor: (row) => row.name },
  { id: 'total', header: 'Total', accessor: (row) => row.total },
  {
    id: 'date',
    header: 'Fecha',
    accessor: (row) => new Date(row.date),
    sortType: 'date',
    render: (row) => row.date,
  },
];

function renderedRowKeys(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent ?? '');
}

describe('DataTable', () => {
  it('sorts strings ascending and descending when a header is clicked', async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Nombre' }));
    expect(renderedRowKeys()).toEqual(['Alfa', 'Beta', 'Zeta']);

    await user.click(screen.getByRole('button', { name: 'Nombre' }));
    expect(renderedRowKeys()).toEqual(['Zeta', 'Beta', 'Alfa']);
  });

  it('sorts numeric columns by value', async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Total' }));

    const totals = screen
      .getAllByRole('row')
      .slice(1)
      .map(
        (row) =>
          within(row).getAllByRole('cell')[1]?.textContent ?? '',
      );

    expect(totals).toEqual(['1', '2', '3']);
  });

  it('sorts date columns chronologically', async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Fecha' }));

    expect(renderedRowKeys()).toEqual(['Alfa', 'Beta', 'Zeta']);
  });
});
