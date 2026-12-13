import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import type {
  CentroComparativaDatos,
  ComparativaCentroReporte,
  ContextoReporte,
  DistribucionReporte,
  PedidoComparativaDatos,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import {
  distribucionFija,
  porcentaje,
  redondear,
  PRIORIDAD_ETIQUETAS,
  PRIORIDAD_ORDEN,
  TIPO_ETIQUETAS,
  TIPO_ORDEN,
} from '../services/distribuciones.js';

function distribucionZonas(
  pedidos: PedidoComparativaDatos[],
): DistribucionReporte[] {
  const conteo = new Map<string, number>();

  for (const pedido of pedidos) {
    conteo.set(pedido.zona, (conteo.get(pedido.zona) ?? 0) + 1);
  }

  return [...conteo.entries()]
    .map(([zona, cantidad]) => ({
      etiqueta: zona,
      cantidad,
      porcentaje: porcentaje(cantidad, pedidos.length),
    }))
    .sort(
      (a, b) =>
        b.cantidad - a.cantidad ||
        a.etiqueta.localeCompare(b.etiqueta),
    );
}

function calcularCumplimiento(datos: CentroComparativaDatos) {
  const totalPedidosRutas = datos.rutas.reduce(
    (total, ruta) => total + ruta.cantidadTotalPedidos,
    0,
  );
  const esperado =
    totalPedidosRutas === 0
      ? 0
      : redondear(
          datos.rutas.reduce(
            (total, ruta) =>
              total +
              ruta.proporcionPedidosTipoEntrega *
                ruta.cantidadTotalPedidos,
            0,
          ) / totalPedidosRutas,
        );
  const pedidosEnRuta = datos.pedidos.filter(
    (pedido) => pedido.idRuta !== null,
  );
  const clasificados = pedidosEnRuta.filter(
    (pedido) => pedido.tipoEntrega !== 'sin_clasificar',
  ).length;
  const actual = porcentaje(clasificados, pedidosEnRuta.length);
  const evaluado = datos.rutas.length > 0 && pedidosEnRuta.length > 0;

  return {
    esperado,
    actual,
    diferencia: redondear(actual - esperado),
    cumple: evaluado && actual >= esperado,
    evaluado,
  };
}

/**
 * Builds a side-by-side comparison of distribution centers using order
 * distributions and the classification balance recorded on generated routes.
 */
export class CompararRutasUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(
    idCentros: number[],
    contexto: ContextoReporte,
  ): Promise<ComparativaCentroReporte[]> {
    const centros = [...new Set(idCentros)];

    if (centros.length === 0) {
      throw new BadRequestException(
        'Debes seleccionar al menos un centro para comparar.',
      );
    }

    if (!contexto.esAdmin) {
      const autorizados = await this.repo.findCentrosAutorizados(
        contexto.idUsuario,
      );
      const noAutorizados = centros.filter(
        (idCentro) => !autorizados.includes(idCentro),
      );

      if (noAutorizados.length > 0) {
        throw new ForbiddenException(
          'No estás autorizado para comparar uno o más centros seleccionados.',
        );
      }
    }

    const datos = await this.repo.obtenerDatosComparativa(centros);
    const datosPorCentro = new Map(
      datos.map((centro) => [centro.idCentro, centro]),
    );

    return centros
      .map((idCentro) => datosPorCentro.get(idCentro))
      .filter(
        (centro): centro is CentroComparativaDatos =>
          centro !== undefined,
      )
      .map((centro) => {
        const pedidosEnRuta = centro.pedidos.filter(
          (pedido) => pedido.idRuta !== null,
        );

        return {
          idCentro: centro.idCentro,
          nombre: centro.nombre,
          totalPedidos: centro.pedidos.length,
          totalPedidosEnRuta: pedidosEnRuta.length,
          totalRutas: centro.rutas.length,
          distribucionZonas: distribucionZonas(centro.pedidos),
          distribucionPrioridades: distribucionFija(
            centro.pedidos,
            PRIORIDAD_ORDEN,
            PRIORIDAD_ETIQUETAS,
            (pedido) => pedido.prioridad,
          ),
          distribucionTipos: distribucionFija(
            pedidosEnRuta,
            TIPO_ORDEN,
            TIPO_ETIQUETAS,
            (pedido) => pedido.tipoEntrega,
          ),
          cumplimiento: calcularCumplimiento(centro),
        };
      });
  }
}
