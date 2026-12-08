import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IniciarRutaForm } from './IniciarRutaForm';
import { rutasService } from '../services/rutasService';
import { useVehiculos } from '../../vehiculos/hooks/useVehiculos';
import type { Ruta } from '../types/ruta';

vi.mock('../../vehiculos/hooks/useVehiculos', () => ({
  useVehiculos: vi.fn(),
}));

vi.mock('../services/rutasService', () => ({
  rutasService: {
    iniciarRuta: vi.fn(),
  },
}));

const mockUseVehiculos = vi.mocked(useVehiculos);
const iniciarRuta = vi.mocked(rutasService.iniciarRuta);

const ruta: Ruta = {
  id: 7,
  estado: 'Pendiente',
  fechaRealizacion: '2026-12-07T10:00:00.000Z',
  cantidadTotalPedidos: 1,
  proporcionPedidosTipoEntrega: 100,
  idLogistico: 2,
  pedidos: [],
  zonasCubiertas: [],
  asignada: { idrepartidor: 3 },
  validada: { idSupervisor: 4, aprobadoRechazado: true },
  realizada: null,
};

describe('IniciarRutaForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseVehiculos.mockReturnValue({
      vehiculos: [
        {
          id: 10,
          capacidad: 20,
          flota: { id: 1, nombre: 'Centro' },
        },
      ],
      isLoading: false,
      error: null,
      refresh: vi.fn(),
    });
  });

  it('inicia la ruta con el vehículo seleccionado', async () => {
    iniciarRuta.mockResolvedValue({ ...ruta, estado: 'En_Curso' });
    const onStarted = vi.fn();

    render(
      <IniciarRutaForm
        ruta={ruta}
        onStarted={onStarted}
        onCancel={vi.fn()}
      />,
    );

    const user = userEvent.setup();
    await user.selectOptions(
      screen.getByLabelText('Vehículo'),
      '10',
    );
    await user.click(screen.getByRole('button', { name: /iniciar ruta/i }));

    await waitFor(() => expect(iniciarRuta).toHaveBeenCalledWith(7, 10));
    expect(onStarted).toHaveBeenCalledOnce();
  });
});
