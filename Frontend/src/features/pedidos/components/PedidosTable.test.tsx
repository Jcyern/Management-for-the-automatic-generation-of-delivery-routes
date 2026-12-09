/**
 * Unit tests for the `PedidosTable` component.
 *
 * Covers empty states, sortable headers, and the edit/delete action
 * visibility driven by the `canModify` permission callback.
 */

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PedidosTable } from './PedidosTable';
import type { Pedido } from '../types/pedido';

function buildPedido(overrides: Partial<Pedido> = {}): Pedido {
  return {
    id: '1',
    centroId: 1,
    centroNombre: 'Centro Habana',
    zonaId: 3,
    tipoEntrega: 'paqueteria',
    prioridad: 'media',
    estado: 'pendiente',
    idRuta: null,
    direccion: 'Calle 23 #10',
    destinatario: 'Ana Pérez',
    idCoordinador: 2,
    creadoPor: 'Coordinador',
    fechaPrevista: '2026-01-01T00:00:00.000Z',
    fechaEntrega: null,
    latitud: null,
    longitud: null,
    ...overrides,
  };
}

const pedidos = [
  buildPedido(),
  buildPedido({
    id: '2',
    destinatario: 'Luis Gómez',
    idCoordinador: 7,
  }),
];

describe('PedidosTable', () => {
  it('shows the empty state when there are no orders', () => {
    render(
      <PedidosTable
        pedidos={[]}
        sortKey="id"
        sortDirection="asc"
        onSort={vi.fn()}
      />,
    );

    expect(
      screen.getByText(
        'No hay pedidos que coincidan con los filtros aplicados.',
      ),
    ).toBeInTheDocument();
  });

  it('renders orders and calls onSort when a sortable header is clicked', async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();

    render(
      <PedidosTable
        pedidos={pedidos}
        sortKey="id"
        sortDirection="asc"
        onSort={onSort}
      />,
    );

    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Luis Gómez')).toBeInTheDocument();

    await user.click(screen.getByText('Destinatario'));

    expect(onSort).toHaveBeenCalledWith('destinatario');
  });

  it('shows the coordinates next to the address when available', () => {
    render(
      <PedidosTable
        pedidos={[
          buildPedido({ latitud: 23.1136, longitud: -82.3666 }),
        ]}
        sortKey="id"
        sortDirection="asc"
        onSort={vi.fn()}
      />,
    );

    expect(
      screen.getByText('23.11360, -82.36660'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Coordenadas: 23.11360, -82.36660'),
    ).toBeInTheDocument();
  });

  it('omits the coordinates when the order has none', () => {
    render(
      <PedidosTable
        pedidos={[buildPedido()]}
        sortKey="id"
        sortDirection="asc"
        onSort={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText(/Coordenadas:/)).not.toBeInTheDocument();
  });

  it('shows edit and delete actions for administrators', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    render(
      <PedidosTable
        pedidos={pedidos}
        sortKey="id"
        sortDirection="asc"
        onSort={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
        canModify={() => true}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Editar pedido 2' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Eliminar pedido 2' }),
    );

    expect(onEdit).toHaveBeenCalledWith(pedidos[1]);
    expect(onDelete).toHaveBeenCalledWith(pedidos[1]);
  });

  it('hides actions for orders the coordinator does not own', () => {
    render(
      <PedidosTable
        pedidos={pedidos}
        sortKey="id"
        sortDirection="asc"
        onSort={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        canModify={(pedido) => pedido.idCoordinador === 2}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Editar pedido 1' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Editar pedido 2' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Eliminar pedido 2' }),
    ).not.toBeInTheDocument();
  });
});
