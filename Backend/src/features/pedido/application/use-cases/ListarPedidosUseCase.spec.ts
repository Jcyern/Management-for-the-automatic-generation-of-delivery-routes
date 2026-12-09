import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Pedido,
  type PedidoParams,
} from '../../domain/Pedido.js';
import { ListarPedidosUseCase } from './ListarPedidosUseCase.js';

const repo = vi.hoisted(() => ({
  guardar: vi.fn(),
  buscarPorId: vi.fn(),
  listar: vi.fn(),
  eliminar: vi.fn(),
}));

const centros = vi.hoisted(() => ({
  puedeCrearPedidos: vi.fn(),
  zonaPerteneceAlCentro: vi.fn(),
  listarCentrosParaPedidos: vi.fn(),
  listarCentrosAutorizados: vi.fn(),
  puedeAccederAlCentro: vi.fn(),
}));

function pedidoPersistido(id: number, estado: PedidoParams['estado']): Pedido {
  return Pedido.rehidratar({
    id,
    prioridad: 'baja',
    tipoEntrega: 'paqueteria',
    fechaPrevista: new Date('2026-01-01T00:00:00.000Z'),
    fechaEntrega: null,
    estado: estado ?? null,
    destinatario: 'Ana Pérez',
    direccion: 'Calle 23 #10',
    coordenadas: { latitud: 23.1, longitud: -82.4 },
    idParada: null,
    idCentro: 1,
    idCoordinador: 2,
    idRuta: null,
    idZona: 3,
    centro: {
      id: 1,
      nombre: 'Centro Norte',
      programaLogistico: 'Programa',
      direccion: null,
      latitud: null,
      longitud: null,
    },
    coordinador: { idUser: 2, nombre: 'Coordinador', especialidad: 'LOGISTICO' },
  });
}

describe('ListarPedidosUseCase', () => {
  let useCase: ListarPedidosUseCase;

  beforeEach(() => {
    vi.resetAllMocks();
    repo.listar.mockResolvedValue([
      pedidoPersistido(1, 'pendiente'),
      pedidoPersistido(2, 'entregado'),
    ]);
    centros.listarCentrosAutorizados.mockResolvedValue([1]);
    useCase = new ListarPedidosUseCase(repo as any, centros as any);
  });

  it('devuelve todos los pedidos cuando no se envían filtros', async () => {
    const resultado = await useCase.execute();

    expect(repo.listar).toHaveBeenCalledWith({});
    expect(resultado).toHaveLength(2);
  });

  it('envía el filtro de estado al repositorio', async () => {
    await useCase.execute({ estado: 'pendiente' });

    expect(repo.listar).toHaveBeenCalledWith({ estado: 'pendiente' });
  });

  it('envía todos los filtros soportados al repositorio', async () => {
    const filtro = {
      estado: 'pendiente',
      tipoEntrega: 'paqueteria',
      prioridad: 'urgente',
      idZona: 3,
    } as const;

    await useCase.execute(filtro);

    expect(repo.listar).toHaveBeenCalledWith(filtro);
  });
});
