import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReporteController } from './ReporteController.js';

const crearReporte = vi.hoisted(() => ({ execute: vi.fn() }));

describe('ReporteController', () => {
  let controller: ReporteController;

  beforeEach(() => {
    vi.resetAllMocks();
    controller = new ReporteController(
      crearReporte as any,
      {} as any,
      {} as any,
      {} as any,
    );
  });

  it('pasa el repartidor del token al crear el reporte', async () => {
    const dto = {
      idRuta: 1,
      entregado: true,
      enTiempo: true,
      descripcion: 'Entregado a tiempo',
    };

    await controller.registrarEntrega(dto, { user: { userId: 5, rol: 'Repartidor' } });

    expect(crearReporte.execute).toHaveBeenCalledWith(
      1,
      5,
      true,
      true,
      'Entregado a tiempo',
    );
  });
});
