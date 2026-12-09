import { BadRequestException } from '@nestjs/common';
import {
  construirMapaCostos,
  planificarParadas,
} from '../../domain/PlanificadorRutas.js';
import type { RutaCreadaReadModel } from '../../domain/ruta.types.js';
import type { GenerarRutaInput } from '../dto/RutaDtos.js';
import { aRutaCreadaOutput } from '../mappers/RutaResponseMapper.js';
import type { CostosZonasPort } from '../ports/CostosZonasPort.js';
import type { RutaRepositoryPort } from '../ports/RutaRepositoryPort.js';
import type { VehiculoRutaPort } from '../ports/VehiculoRutaPort.js';

export class GenerarRutaUseCase {
  constructor(
    private readonly repo: RutaRepositoryPort,
    private readonly costos: CostosZonasPort,
    private readonly vehiculos: VehiculoRutaPort,
  ) {}

  async execute(input: GenerarRutaInput): Promise<RutaCreadaReadModel> {
    const criterio = input.criterio ?? 'distancia';
    const pedidosIds = [...new Set(input.pedidosIds)];

    const [logisticoExiste, pedidos, vehiculo] = await Promise.all([
      this.repo.existeLogistico(input.idLogistico),
      this.repo.buscarPedidosParaGeneracion(pedidosIds),
      this.vehiculos.obtenerVehiculo(input.idVehiculo),
    ]);

    if (!logisticoExiste) {
      throw new BadRequestException(`El logístico ${input.idLogistico} no existe.`);
    }

    if (pedidos.length !== pedidosIds.length) {
      const encontrados = new Set(pedidos.map((p) => p.id));
      const faltantes = pedidosIds.filter((id) => !encontrados.has(id));
      throw new BadRequestException(`Pedidos no encontrados: ${faltantes.join(', ')}.`);
    }

    if (!vehiculo) {
      throw new BadRequestException(`El vehículo ${input.idVehiculo} no existe.`);
    }
    if (pedidosIds.length > vehiculo.capacidad) {
      throw new BadRequestException(
        `La ruta supera la capacidad del vehículo: ${pedidosIds.length} pedidos > ${vehiculo.capacidad}.`,
      );
    }

    const centros = [...new Set(pedidos.map((p) => p.idCentro))];
    if (centros.length !== 1) {
      throw new BadRequestException(
        'No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.',
      );
    }
    const idCentro = centros[0]!;
    if (input.idCentro !== undefined && input.idCentro !== idCentro) {
      throw new BadRequestException(
        'El centro indicado no coincide con el centro de los pedidos.',
      );
    }

    if (pedidos.some((p) => p.idRuta !== null)) {
      throw new BadRequestException('Algunos pedidos ya pertenecen a otra ruta.');
    }

    const centro = await this.repo.buscarCentroCoords(idCentro);
    if (!centro) throw new BadRequestException(`El centro ${idCentro} no existe.`);

    if (centro.latitud == null || centro.longitud == null) {
      throw new BadRequestException(
        'El centro no tiene coordenadas. Actualiza su ubicación antes de generar rutas.',
      );
    }

    const sinCoords = pedidos
      .filter((p) => p.latitud == null || p.longitud == null)
      .map((p) => p.id);
    if (sinCoords.length > 0) {
      throw new BadRequestException(
        `Los pedidos sin coordenadas no pueden incluirse en la ruta: ${sinCoords.join(', ')}.`,
      );
    }

    if (input.idReporte !== undefined) {
      const existeReporte = await this.repo.existeReporte(input.idReporte);
      if (!existeReporte) {
        throw new BadRequestException(`El reporte ${input.idReporte} no existe.`);
      }
      const rutaConReporte = await this.repo.rutaPorReporte(input.idReporte);
      if (rutaConReporte) {
        throw new BadRequestException(
          `El reporte ${input.idReporte} ya está asignado a la ruta ${rutaConReporte.id}.`,
        );
      }
    }

    const zonasPedidos = [...new Set(pedidos.map((p) => p.idZona))];
    const costosZonas = await this.costos.obtenerMatriz(zonasPedidos, criterio);
    const plan = planificarParadas({
      pedidos,
      centro: { latitud: centro.latitud, longitud: centro.longitud },
      costosZonas: construirMapaCostos(costosZonas),
      criterio,
    });

    const cantidadTotalPedidos = pedidos.length;
    const clasificados = pedidos.filter(
      (p) => p.tipoEntrega !== 'Sin_Clasificar',
    ).length;
    const proporcionPedidosTipoEntrega = Math.max(
      1,
      Math.round((clasificados / cantidadTotalPedidos) * 100),
    );

    const ruta = await this.repo.crearRutaConParadas({
      fechaRealizacion: new Date(input.fechaRealizacion),
      proporcionPedidosTipoEntrega,
      cantidadTotalPedidos,
      idLogistico: input.idLogistico,
      ...(input.idReporte !== undefined ? { idReporte: input.idReporte } : {}),
      zonasIds: zonasPedidos,
      pedidosIds,
      paradas: plan,
    });

    return aRutaCreadaOutput(ruta);
  }
}
