/**
 * Unit tests for the `rutasService` HTTP contract.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request } from '../../../lib/apiClient';
import {
  DuplicateRouteAssignmentError,
  rutasService,
} from './rutasService';

vi.mock('../../../lib/apiClient', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../lib/apiClient')>();
  return { ...actual, request: vi.fn() };
});

const mockRequest = vi.mocked(request);
const fechaRealizacion = '2026-12-03T10:00:00.000Z';

describe('rutasService.generateRuta', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('envía el idVehiculo en el POST /ruta', async () => {
    mockRequest.mockResolvedValue({ id: 7 } as never);

    await rutasService.generateRuta(['1', '2'], fechaRealizacion, 5, 3);

    expect(mockRequest).toHaveBeenCalledWith('/ruta', {
      method: 'POST',
      body: JSON.stringify({
        pedidosIds: [1, 2],
        fechaRealizacion,
        idLogistico: 5,
        idVehiculo: 3,
      }),
    });
  });

  it('no llama al backend si no hay pedidos seleccionados', async () => {
    await expect(
      rutasService.generateRuta([], fechaRealizacion, 5, 3),
    ).rejects.toThrow('No hay pedidos seleccionados para generar la ruta');
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it('propaga el mensaje de error del backend', async () => {
    mockRequest.mockRejectedValue(
      new ApiError('La ruta supera la capacidad del vehículo', 400),
    );

    await expect(
      rutasService.generateRuta(['1'], fechaRealizacion, 5, 3),
    ).rejects.toThrow('La ruta supera la capacidad del vehículo');
  });
});

describe('rutasService.update', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('envía los parámetros de equilibrio de la ruta', async () => {
    mockRequest.mockResolvedValue({ id: 7 } as never);

    await rutasService.update(7, {
      estado: 'Pendiente',
      proporcionPedidosTipoEntrega: 75,
      cantidadTotalPedidos: 12,
      zonasIds: [1, 3],
    });

    expect(mockRequest).toHaveBeenCalledWith('/ruta/7', {
      method: 'PUT',
      body: JSON.stringify({
        estado: 'Pendiente',
        proporcionPedidosTipoEntrega: 75,
        cantidadTotalPedidos: 12,
        zonasIds: [1, 3],
      }),
    });
  });
});

describe('rutasService.solicitarCambio', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('envía los criterios seleccionados al endpoint de ajuste', async () => {
    mockRequest.mockResolvedValue(undefined);

    await rutasService.solicitarCambio(7, {
      cambiarProporcion: true,
      cambiarCantidad: false,
      cambiarZonas: true,
      proporcionSugerida: 80,
      zonasSugeridasIds: [2, 3],
      observaciones: 'Equilibrar zonas',
    });

    expect(mockRequest).toHaveBeenCalledWith('/ruta/7/solicitud-cambio', {
      method: 'PUT',
      body: JSON.stringify({
        cambiarProporcion: true,
        cambiarCantidad: false,
        cambiarZonas: true,
        proporcionSugerida: 80,
        zonasSugeridasIds: [2, 3],
        observaciones: 'Equilibrar zonas',
      }),
    });
  });
});

describe('rutasService.assign', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('maps a 409 response to a duplicate-assignment error', async () => {
    const message = 'Esta ruta ya se encuentra asignada a este repartidor.';
    mockRequest.mockRejectedValue(new ApiError(message, 409));

    const ejecucion = rutasService.assign(7, {
      idRepartidor: 5,
      fecha: '2026-12-05T09:30:00.000Z',
    });

    await expect(ejecucion).rejects.toBeInstanceOf(
      DuplicateRouteAssignmentError,
    );
    await expect(ejecucion).rejects.toThrow(message);
  });

  it('keeps non-conflict errors unchanged', async () => {
    const error = new ApiError('No autorizado', 403);
    mockRequest.mockRejectedValue(error);

    await expect(
      rutasService.assign(7, {
        idRepartidor: 5,
        fecha: '2026-12-05T09:30:00.000Z',
      }),
    ).rejects.toBe(error);
  });
});

describe('rutasService.getById', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requests the route detail endpoint', async () => {
    const ruta = { id: 7, paradas: [] };
    mockRequest.mockResolvedValue(ruta);

    await expect(rutasService.getById(7)).resolves.toBe(ruta);
    expect(mockRequest).toHaveBeenCalledWith('/ruta/7');
  });
});

describe('rutasService.getGeometria', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requests the route geometry endpoint', async () => {
    const geometria = {
      geometria: [
        [23.13, -82.38],
        [23.12, -82.36],
      ] as [number, number][],
    };
    mockRequest.mockResolvedValue(geometria);

    await expect(rutasService.getGeometria(7)).resolves.toBe(geometria);
    expect(mockRequest).toHaveBeenCalledWith('/ruta/7/geometria');
  });
});

describe('rutasService.validate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends the supervisor decision to the validation endpoint', async () => {
    const validacion = {
      idRuta: 7,
      idSupervisor: 3,
      aprobadoRechazado: false,
    };
    const data = {
      fecha: '2026-12-02T10:00:00.000Z',
      observaciones: 'Zona saturada',
      aprobadoRechazado: false,
    };
    mockRequest.mockResolvedValue(validacion);

    await expect(rutasService.validate(7, data)).resolves.toBe(validacion);
    expect(mockRequest).toHaveBeenCalledWith('/ruta/7/validar', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  });
});

describe('rutasService ejecución de ruta', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('inicia la ruta sin cuerpo (el vehículo ya viene de la generación)', async () => {
    const ruta = { id: 7, estado: 'En_Curso' };
    mockRequest.mockResolvedValue(ruta);

    await expect(rutasService.iniciarRuta(7)).resolves.toBe(ruta);
    expect(mockRequest).toHaveBeenCalledWith('/ruta/7/iniciar', {
      method: 'PUT',
    });
  });

  it('termina la ruta sin cuerpo', async () => {
    const ruta = { id: 7, estado: 'Terminada' };
    mockRequest.mockResolvedValue(ruta);

    await expect(rutasService.terminarRuta(7)).resolves.toBe(ruta);
    expect(mockRequest).toHaveBeenCalledWith('/ruta/7/terminar', {
      method: 'PUT',
    });
  });

  it('registra el resultado de una parada', async () => {
    const ruta = { id: 7, paradas: [] };
    const data = {
      estado: 'Entregado' as const,
      fechaEntrega: '2026-12-07T12:00:00.000Z',
      observacion: 'Recibido',
    };
    mockRequest.mockResolvedValue(ruta);

    await expect(rutasService.registrarEntrega(7, 10, data)).resolves.toBe(
      ruta,
    );
    expect(mockRequest).toHaveBeenCalledWith(
      '/ruta/7/paradas/10/entrega',
      {
        method: 'PUT',
        body: JSON.stringify(data),
      },
    );
  });
});
