import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IniciarRutaForm } from './IniciarRutaForm';
import { rutasService } from '../services/rutasService';
import type { Ruta } from '../types/ruta';

vi.mock('../services/rutasService', () => ({
  rutasService: {
    iniciarRuta: vi.fn(),
  },
}));

const iniciarRuta = vi.mocked(rutasService.iniciarRuta);

const ruta: Ruta = {
  id: 7,
  estado: 'Pendiente',
  fechaRealizacion: '2026-12-07T10:00:00.000Z',
  cantidadTotalPedidos: 1,
  proporcionPedidosTipoEntrega: 100,
  idLogistico: 2,
  vehiculo: { id: 10, capacidad: 30, flotaID: 1 },
  pedidos: [],
  zonasCubiertas: [],
  asignada: { idrepartidor: 3 },
  validada: { idSupervisor: 4, aprobadoRechazado: true },
  realizada: null,
};

describe('IniciarRutaForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inicia la ruta sin pedir vehículo', async () => {
    iniciarRuta.mockResolvedValue({ ...ruta, estado: 'En_Curso' });
    const onStarted = vi.fn();

    render(
      <IniciarRutaForm
        ruta={ruta}
        onStarted={onStarted}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText('Vehículo')).not.toBeInTheDocument();
    expect(
      screen.getByText('Vehículo #10 · capacidad 30 pedidos'),
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /iniciar ruta/i }));

    await waitFor(() => expect(iniciarRuta).toHaveBeenCalledWith(7));
    expect(onStarted).toHaveBeenCalledOnce();
  });
});
