/**
 * Unit tests for the route-assignment form.
 *
 * Covers duplicate conflicts and successful assignment callbacks.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AsignarRutaForm } from './AsignarRutaForm';
import {
  DuplicateRouteAssignmentError,
  rutasService,
} from '../services/rutasService';
import type { Ruta, RutaAsignacion } from '../types/ruta';

vi.mock('../services/rutasService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../services/rutasService')>();
  return {
    ...actual,
    rutasService: {
      ...actual.rutasService,
      getRepartidores: vi.fn(),
      assign: vi.fn(),
    },
  };
});

const ruta: Ruta = {
  id: 7,
  estado: 'Pendiente',
  fechaRealizacion: '2026-12-05T09:30:00.000Z',
  cantidadTotalPedidos: 3,
  proporcionPedidosTipoEntrega: 100,
  idLogistico: 2,
  pedidos: [{ id: 1, idCentro: 1 }],
  zonasCubiertas: [],
  asignada: null,
  validada: null,
  realizada: null,
};

describe('AsignarRutaForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(rutasService.getRepartidores).mockResolvedValue([
      { idUser: 5, nombre: 'Luis Gómez', centros: [{ id: 1, nombre: 'Centro Test' }] },
    ]);
  });

  it('shows the duplicate-assignment message and keeps the form open', async () => {
    const user = userEvent.setup();
    const message = 'Esta ruta ya se encuentra asignada a este repartidor.';
    const onAssigned = vi.fn();
    vi.mocked(rutasService.assign).mockRejectedValue(
      new DuplicateRouteAssignmentError(message),
    );

    render(
      <AsignarRutaForm
        ruta={ruta}
        onAssigned={onAssigned}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByRole('option', { name: 'Luis Gómez' });
    await user.selectOptions(screen.getByLabelText('Repartidor'), '5');
    await user.click(screen.getByRole('button', { name: 'Asignar ruta' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(onAssigned).not.toHaveBeenCalled();
    expect(rutasService.assign).toHaveBeenCalledWith(7, {
      idRepartidor: 5,
      fecha: expect.any(String),
    });
  });

  it('notifies the parent after a successful assignment', async () => {
    const user = userEvent.setup();
    const onAssigned = vi.fn();
    vi.mocked(rutasService.assign).mockResolvedValue({
      idRuta: 7,
      idrepartidor: 5,
    });

    render(
      <AsignarRutaForm
        ruta={ruta}
        onAssigned={onAssigned}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByRole('option', { name: 'Luis Gómez' });
    await user.selectOptions(screen.getByLabelText('Repartidor'), '5');
    await user.click(screen.getByRole('button', { name: 'Asignar ruta' }));

    expect(onAssigned).toHaveBeenCalledTimes(1);
  });

  it('disables the submit button while the assignment is in progress', async () => {
    const user = userEvent.setup();
    const onAssigned = vi.fn();
    let resolver!: (value: RutaAsignacion) => void;
    const pending = new Promise<RutaAsignacion>((resolve) => {
      resolver = resolve;
    });
    vi.mocked(rutasService.assign).mockReturnValue(pending);

    render(
      <AsignarRutaForm
        ruta={ruta}
        onAssigned={onAssigned}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByRole('option', { name: 'Luis Gómez' });
    await user.selectOptions(screen.getByLabelText('Repartidor'), '5');
    await user.click(screen.getByRole('button', { name: 'Asignar ruta' }));

    expect(
      screen.getByRole('button', { name: 'Asignando...' }),
    ).toBeDisabled();

    resolver({ idRuta: 7, idrepartidor: 5 });
    await waitFor(() => expect(onAssigned).toHaveBeenCalledTimes(1));
  });

  it('disables the submit button until a driver is selected', async () => {
    render(
      <AsignarRutaForm
        ruta={ruta}
        onAssigned={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByRole('option', { name: 'Luis Gómez' });

    expect(
      screen.getByRole('button', { name: 'Asignar ruta' }),
    ).toBeDisabled();
  });
});
