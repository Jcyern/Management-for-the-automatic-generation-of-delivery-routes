import {
  AccesoDenegado,
  RecursoNoEncontrado,
} from '../../../../shared/domain/DomainError.js';
import { Reporte } from '../../domain/Reporte.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CrearReporteUseCase } from './CrearReporteUseCase.js';

const repo = vi.hoisted(() => ({ guardar: vi.fn() }));
const rutas = vi.hoisted(() => ({ obtenerAsignacion: vi.fn() }));

const crearReporte = new CrearReporteUseCase(repo as any, rutas as any);

describe('CrearReporteUseCase', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    rutas.obtenerAsignacion.mockResolvedValue({
      id: 1,
      idRepartidorAsignado: 5,
    });
    repo.guardar.mockImplementation(async (reporte: Reporte) =>
      Reporte.rehidratar({
        id: 9,
        fecha: reporte.fecha,
        entregado: reporte.entregado,
        enTiempo: reporte.enTiempo,
        descripcion: reporte.descripcion,
      }),
    );
  });

  it('crea el reporte cuando la ruta está asignada al repartidor', async () => {
    await expect(
      crearReporte.execute(1, 5, true, true, 'Entregado a tiempo'),
    ).resolves.toEqual({ id: 9, entregado: true, enTiempo: true });

    expect(rutas.obtenerAsignacion).toHaveBeenCalledWith(1);
    expect(repo.guardar).toHaveBeenCalledOnce();
  });

  it('rechaza la creación si la ruta no existe', async () => {
    rutas.obtenerAsignacion.mockResolvedValue(null);

    await expect(
      crearReporte.execute(99, 5, true, true, 'Entregado a tiempo'),
    ).rejects.toBeInstanceOf(RecursoNoEncontrado);
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza la creación si la ruta está asignada a otro repartidor', async () => {
    rutas.obtenerAsignacion.mockResolvedValue({
      id: 1,
      idRepartidorAsignado: 6,
    });

    await expect(
      crearReporte.execute(1, 5, true, true, 'Entregado a tiempo'),
    ).rejects.toBeInstanceOf(AccesoDenegado);
    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('rechaza la creación si la ruta no está asignada', async () => {
    rutas.obtenerAsignacion.mockResolvedValue({
      id: 1,
      idRepartidorAsignado: null,
    });

    await expect(
      crearReporte.execute(1, 5, true, true, 'Entregado a tiempo'),
    ).rejects.toThrow('La ruta no está asignada a ti.');
    expect(repo.guardar).not.toHaveBeenCalled();
  });
});
