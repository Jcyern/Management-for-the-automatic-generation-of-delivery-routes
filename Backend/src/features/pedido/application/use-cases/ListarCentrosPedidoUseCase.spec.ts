import { describe, expect, it, vi } from 'vitest';
import type { CentroPedidoPort } from '../ports/CentroPedidoPort.js';
import { ListarCentrosPedidoUseCase } from './ListarCentrosPedidoUseCase.js';

const listarCentrosParaPedidos = vi.fn();

function crearPuerto(): CentroPedidoPort {
  return {
    puedeCrearPedidos: vi.fn(),
    zonaPerteneceAlCentro: vi.fn(),
    listarCentrosParaPedidos,
    listarCentrosAutorizados: vi.fn(),
    puedeAccederAlCentro: vi.fn(),
  };
}

describe('ListarCentrosPedidoUseCase', () => {
  it('delega en el puerto con el usuario y el alcance recibidos', async () => {
    const centros = crearPuerto();
    const esperado = [
      { id: 1, nombre: 'Centro Norte', zonas: [{ id: 2, nombre: 'Norte' }] },
    ];
    listarCentrosParaPedidos.mockResolvedValue(esperado);

    await expect(
      new ListarCentrosPedidoUseCase(centros).execute(9, false),
    ).resolves.toEqual(esperado);
    expect(listarCentrosParaPedidos).toHaveBeenCalledWith(9, false);
  });
});
