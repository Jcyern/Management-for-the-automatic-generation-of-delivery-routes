import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EjecutarRutaModal } from './EjecutarRutaModal';
import { rutasService } from '../services/rutasService';
import { reprogramacionesService } from '../../reprogramaciones/services/reprogramacionesService';
import type { Ruta } from '../types/ruta';

function buildRuta(overrides: Partial<Ruta> = {}): Ruta {
  return {
    id: 7,
    estado: 'En_Curso',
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
        estadoEjecucion: 'Pendiente',
        observacionEntrega: null,
        distanciaDesdeAnteriorKm: 1.2,
        tiempoEstimadoMin: 5,
        pedidoAsociados: [
          {
            id: 4,
            destinatario: 'Ana Pérez',
            direccion: 'Calle 23 #10',
            prioridad: 'Media',
            tipoEntrega: 'Paqueteria',
            estado: 'En_Ruta',
            fechaPrevista: '2026-12-07T12:00:00.000Z',
            fechaEntrega: null,
            idZona: 1,
            idCentro: 1,
            idCoordinador: 2,
          },
        ],
      },
      {
        id: 11,
        orden: 2,
        estadoEjecucion: 'Pendiente',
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
            estado: 'En_Ruta',
            fechaPrevista: '2026-12-07T13:00:00.000Z',
            fechaEntrega: null,
            idZona: 1,
            idCentro: 1,
            idCoordinador: 2,
          },
        ],
      },
    ],
    ...overrides,
  };
}

describe('EjecutarRutaModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(rutasService, 'getById').mockResolvedValue(buildRuta());
  });

  it('registra una parada entregada y actualiza la ruta', async () => {
    const ruta = buildRuta();
    const actualizada = {
      ...ruta,
      paradas: [
        {
          ...ruta.paradas![0]!,
          estadoEjecucion: 'Visitada' as const,
          observacionEntrega: 'Recibido',
          pedidoAsociados: [
            {
              ...ruta.paradas![0]!.pedidoAsociados[0]!,
              estado: 'Entregado',
              fechaEntrega: '2026-12-07T12:00:00.000Z',
            },
          ],
        },
        ruta.paradas![1]!,
      ],
    };
    const registrar = vi
      .spyOn(rutasService, 'registrarEntrega')
      .mockResolvedValue(actualizada);
    const onUpdated = vi.fn();

    render(
      <EjecutarRutaModal
        ruta={ruta}
        onUpdated={onUpdated}
        onClose={vi.fn()}
      />,
    );

    const user = userEvent.setup();
    await user.type(
      screen.getByLabelText('Observación de la parada 1'),
      'Recibido',
    );
    await user.click(screen.getAllByRole('button', { name: /entregado/i })[0]!);

    await waitFor(() => {
      expect(registrar).toHaveBeenCalledWith(7, 10, {
        estado: 'Entregado',
        fechaEntrega: expect.any(String),
        observacion: 'Recibido',
      });
    });
    expect(onUpdated).toHaveBeenCalledWith(actualizada);
    expect(screen.getByText('Recibido')).toBeInTheDocument();
  });

  it('permite solicitar la reprogramación de una parada completa sin fecha', async () => {
    const ruta = buildRuta();
    const solicitar = vi
      .spyOn(reprogramacionesService, 'create')
      .mockResolvedValue([]);
    const onUpdated = vi.fn();

    render(
      <EjecutarRutaModal
        ruta={ruta}
        onUpdated={onUpdated}
        onClose={vi.fn()}
      />,
    );

    const user = userEvent.setup();
    await user.click(
      screen.getAllByRole('button', { name: /reprogramar/i })[0]!,
    );

    await waitFor(() => {
      expect(solicitar).toHaveBeenCalledWith({ idParada: 10 });
    });
    expect(onUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        paradas: expect.arrayContaining([
          expect.objectContaining({
            id: 10,
            estadoEjecucion: 'Reprogramacion_Solicitada',
          }),
        ]),
      }),
    );
    expect(screen.getByText('Reprogramación solicitada')).toBeInTheDocument();
    expect(screen.queryByLabelText(/fecha/i)).not.toBeInTheDocument();
  });

  it('muestra el estado actualizado de la ruta al abrirse', async () => {
    const ruta = buildRuta();
    vi.mocked(rutasService.getById).mockResolvedValue({
      ...ruta,
      paradas: [
        {
          ...ruta.paradas![0]!,
          estadoEjecucion: 'Reprogramada',
          pedidoAsociados: [],
        },
        ruta.paradas![1]!,
      ],
    });

    render(
      <EjecutarRutaModal
        ruta={ruta}
        onUpdated={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByText('Reprogramada')).toBeInTheDocument();
    expect(
      screen.getByText(/Pedido reprogramado: volvió al listado/i),
    ).toBeInTheDocument();
  });

  it('solo permite terminar cuando todas las paradas están cerradas', async () => {
    const ruta = buildRuta();
    const onUpdated = vi.fn();
    const terminar = vi
      .spyOn(rutasService, 'terminarRuta')
      .mockResolvedValue({ ...ruta, estado: 'Terminada' });

    render(
      <EjecutarRutaModal
        ruta={ruta}
        onUpdated={onUpdated}
        onClose={vi.fn()}
      />,
    );

    const boton = screen.getByRole('button', { name: /terminar ruta/i });
    expect(boton).toBeDisabled();

    vi.spyOn(rutasService, 'registrarEntrega')
      .mockResolvedValueOnce({
        ...ruta,
        paradas: [
          {
            ...ruta.paradas![0]!,
            estadoEjecucion: 'Visitada',
          },
          ruta.paradas![1]!,
        ],
      })
      .mockResolvedValueOnce({
        ...ruta,
        paradas: [
          { ...ruta.paradas![0]!, estadoEjecucion: 'Visitada' },
          { ...ruta.paradas![1]!, estadoEjecucion: 'Fallida' },
        ],
      });

    const user = userEvent.setup();
    const entregado = screen.getAllByRole('button', { name: /entregado/i });
    await user.click(entregado[0]!);
    await waitFor(() => expect(entregado[0]).not.toBeInTheDocument());
    const fallido = screen.getAllByRole('button', { name: /fallido/i });
    await user.click(fallido[0]!);
    await waitFor(() => expect(entregado[0]).not.toBeInTheDocument());

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /terminar ruta/i }),
      ).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: /terminar ruta/i }));

    await waitFor(() => expect(terminar).toHaveBeenCalledWith(7));
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Luis Gómez')).toBeInTheDocument();
  });
});
