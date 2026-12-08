import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MisEntregasPage } from './MisEntregasPage';
import { rutasService } from '../../services/rutasService';
import type { Ruta } from '../../types/ruta';

vi.mock('../../services/rutasService', () => ({
  rutasService: {
    getMisRutas: vi.fn(),
  },
}));

const getMisRutas = vi.mocked(rutasService.getMisRutas);

function buildRuta(): Ruta {
  return {
    id: 7,
    estado: 'Terminada',
    fechaRealizacion: '2026-12-07T10:00:00.000Z',
    cantidadTotalPedidos: 2,
    proporcionPedidosTipoEntrega: 100,
    idLogistico: 2,
    pedidos: [],
    zonasCubiertas: [],
    asignada: { idrepartidor: 3 },
    validada: { idSupervisor: 4, aprobadoRechazado: true },
    realizada: { idRepartidor: 3 },
    paradas: [
      {
        id: 10,
        orden: 1,
        estadoEjecucion: 'Visitada',
        observacionEntrega: 'Recibido por portería',
        distanciaDesdeAnteriorKm: 1.2,
        tiempoEstimadoMin: 5,
        pedidoAsociados: [
          {
            id: 4,
            destinatario: 'Ana Pérez',
            direccion: 'Calle 23 #10',
            prioridad: 'Media',
            tipoEntrega: 'Paqueteria',
            estado: 'Entregado',
            fechaPrevista: '2026-12-07T12:00:00.000Z',
            fechaEntrega: '2026-12-07T11:30:00.000Z',
            idZona: 1,
            idCentro: 1,
            idCoordinador: 2,
          },
        ],
      },
      {
        id: 11,
        orden: 2,
        estadoEjecucion: 'Fallida',
        observacionEntrega: null,
        distanciaDesdeAnteriorKm: 2.1,
        tiempoEstimadoMin: 8,
        pedidoAsociados: [
          {
            id: 5,
            destinatario: 'Luis Gómez',
            direccion: 'Calle 45 #12',
            prioridad: 'Baja',
            tipoEntrega: 'Documentos',
            estado: 'Fallido',
            fechaPrevista: '2026-12-07T13:00:00.000Z',
            fechaEntrega: '2026-12-07T13:30:00.000Z',
            idZona: 1,
            idCentro: 1,
            idCoordinador: 2,
          },
        ],
      },
    ],
  };
}

describe('MisEntregasPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el historial de entregas y fallos del repartidor', async () => {
    getMisRutas.mockResolvedValue([buildRuta()]);

    render(<MisEntregasPage />);

    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Luis Gómez')).toBeInTheDocument();
    expect(screen.getByText('Entregado')).toBeInTheDocument();
    expect(screen.getByText('Fallido')).toBeInTheDocument();
    expect(screen.getByText('Recibido por portería')).toBeInTheDocument();
    expect(getMisRutas).toHaveBeenCalledOnce();
  });

  it('muestra un mensaje vacío cuando no hay entregas', async () => {
    getMisRutas.mockResolvedValue([]);

    render(<MisEntregasPage />);

    expect(
      await screen.findByText('Aún no tienes entregas registradas.'),
    ).toBeInTheDocument();
  });
});
