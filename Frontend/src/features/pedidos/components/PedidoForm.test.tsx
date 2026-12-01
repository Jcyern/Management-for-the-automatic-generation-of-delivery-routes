/**
 * Unit tests for the `PedidoForm` component.
 *
 * Covers required-field validation, payload normalization, optional dates,
 * edit defaults, and cancel behavior.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PedidoForm } from './PedidoForm';
import { useCentrosPedido } from '../hooks/useCentrosPedido';
import { DuplicatePedidoError } from '../services/pedidosService';

vi.mock('../hooks/useCentrosPedido', () => ({
  useCentrosPedido: vi.fn(),
}));

const mockUseCentrosPedido = vi.mocked(useCentrosPedido);

describe('PedidoForm', () => {
  beforeEach(() => {
    mockUseCentrosPedido.mockReturnValue({
      centros: [
        {
          id: 1,
          nombre: 'Centro Norte',
          zonas: [{ id: 10, nombre: 'Zona A' }],
        },
      ],
      isLoading: false,
      error: null,
      refresh: vi.fn(),
    });
  });

  it('validates required fields before submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PedidoForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

    expect(
      await screen.findByText('El destinatario es obligatorio.'),
    ).toBeInTheDocument();
    expect(screen.getByText('La dirección es obligatoria.')).toBeInTheDocument();
    expect(screen.getByText('Seleccione un centro.')).toBeInTheDocument();
    expect(screen.getByText('Seleccione una zona.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed values and numeric identifiers', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PedidoForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.type(
      screen.getByLabelText('Destinatario'),
      '  Ana Pérez  ',
    );
    await user.type(
      screen.getByLabelText('Dirección'),
      '  Calle 23 #10  ',
    );
    await user.selectOptions(screen.getByLabelText('Centro'), '1');
    await user.selectOptions(screen.getByLabelText('Zona'), '10');
    await user.selectOptions(
      screen.getByLabelText('Tipo de entrega'),
      'documentos',
    );
    await user.selectOptions(screen.getByLabelText('Prioridad'), 'urgente');
    fireEvent.change(screen.getByLabelText('Fecha prevista'), {
      target: { value: '2026-12-05T09:30' },
    });

    await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

    expect(onSubmit).toHaveBeenCalledWith({
      destinatario: 'Ana Pérez',
      direccion: 'Calle 23 #10',
      centroId: 1,
      zonaId: 10,
      tipoEntrega: 'documentos',
      prioridad: 'urgente',
      fechaPrevista: '2026-12-05T09:30',
    });
  });

  it('omits the optional expected date when empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<PedidoForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText('Destinatario'), 'Ana Pérez');
    await user.type(screen.getByLabelText('Dirección'), 'Calle 23 #10');
    await user.selectOptions(screen.getByLabelText('Centro'), '1');
    await user.selectOptions(screen.getByLabelText('Zona'), '10');
    await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

    expect(onSubmit).toHaveBeenCalledWith({
      destinatario: 'Ana Pérez',
      direccion: 'Calle 23 #10',
      centroId: 1,
      zonaId: 10,
      tipoEntrega: 'paqueteria',
      prioridad: 'media',
    });
  });

  it('shows the duplicate message returned by the service', async () => {
    const user = userEvent.setup();
    const message =
      'Ya existe un pedido con estos datos (centro, zona, dirección, destinatario y fecha prevista). Por favor, modifique la información.';
    const serviceCreate = vi
      .fn()
      .mockRejectedValue(new DuplicatePedidoError(message));

    render(
      <PedidoForm
        onSubmit={async (data) => {
          await serviceCreate(data);
        }}
        onCancel={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText('Destinatario'), 'Ana Pérez');
    await user.type(screen.getByLabelText('Dirección'), 'Calle 23 #10');
    await user.selectOptions(screen.getByLabelText('Centro'), '1');
    await user.selectOptions(screen.getByLabelText('Zona'), '10');
    await user.click(screen.getByRole('button', { name: 'Crear pedido' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(serviceCreate).toHaveBeenCalledTimes(1);
  });

  it('loads initial values when editing an order', () => {
    render(
      <PedidoForm
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        submitLabel="Guardar cambios"
        initialData={{
          destinatario: 'Ana Pérez',
          direccion: 'Calle 23 #10',
          centroId: '1',
          zonaId: '10',
          tipoEntrega: 'perecederos',
          prioridad: 'baja',
          fechaPrevista: '2026-12-05T09:30',
        }}
      />,
    );

    expect(screen.getByLabelText('Destinatario')).toHaveValue('Ana Pérez');
    expect(screen.getByLabelText('Dirección')).toHaveValue('Calle 23 #10');
    expect(screen.getByLabelText('Centro')).toHaveValue('1');
    expect(screen.getByLabelText('Zona')).toHaveValue('10');
    expect(screen.getByLabelText('Tipo de entrega')).toHaveValue(
      'perecederos',
    );
    expect(screen.getByLabelText('Prioridad')).toHaveValue('baja');
    expect(screen.getByLabelText('Fecha prevista')).toHaveValue(
      '2026-12-05T09:30',
    );
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    ).toBeInTheDocument();
  });

  it('disables the submit button while the request is in progress', () => {
    render(
      <PedidoForm onSubmit={vi.fn()} onCancel={vi.fn()} isSubmitting />,
    );

    expect(
      screen.getByRole('button', { name: 'Guardando...' }),
    ).toBeDisabled();
  });

  it('calls onCancel when the cancel button is clicked', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(<PedidoForm onSubmit={vi.fn()} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
