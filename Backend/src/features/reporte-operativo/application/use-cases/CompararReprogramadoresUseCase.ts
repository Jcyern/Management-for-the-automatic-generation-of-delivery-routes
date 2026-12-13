import type {
  ComparacionReprogramadorReporte,
  ContextoReporte,
  ReporteFiltroInput,
} from '../dto/ReporteDtos.js';
import type { ReporteRepositoryPort } from '../ports/ReporteRepositoryPort.js';
import { calcularRendimientoRepartidores } from '../services/calcularRendimientoRepartidores.js';
import { resolverFiltroReporte } from '../services/resolverFiltroReporte.js';

interface AcumuladoFlota {
  paradasAsignadas: number;
  paradasEnTiempo: number;
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Compares drivers that requested reprogramming against their fleet average.
 *
 * Both the driver and the fleet average use the same on-time stop rate and
 * the same resolved center, date and priority filters.
 */
export class CompararReprogramadoresUseCase {
  constructor(private readonly repo: ReporteRepositoryPort) {}

  async execute(
    filtro: ReporteFiltroInput,
    contexto: ContextoReporte,
  ): Promise<ComparacionReprogramadorReporte[]> {
    const filtroResuelto = await resolverFiltroReporte(
      this.repo,
      filtro,
      contexto,
    );
    if (!filtroResuelto) return [];

    const [reprogramadores, rutas] = await Promise.all([
      this.repo.listarReprogramadores(filtroResuelto),
      this.repo.listarRutasParaRendimiento(filtroResuelto),
    ]);

    const rendimientos = calcularRendimientoRepartidores(
      rutas,
      filtroResuelto.prioridad,
    );
    const rendimientoPorRepartidor = new Map(
      rendimientos.map((fila) => [fila.idRepartidor, fila]),
    );

    const flotas = new Map<number, AcumuladoFlota>();
    for (const fila of rendimientos) {
      const acumulado = flotas.get(fila.idFlota) ?? {
        paradasAsignadas: 0,
        paradasEnTiempo: 0,
      };
      acumulado.paradasAsignadas += fila.paradasAsignadas;
      acumulado.paradasEnTiempo += fila.paradasEnTiempo;
      flotas.set(fila.idFlota, acumulado);
    }

    return reprogramadores
      .map((reprogramador) => {
        const rendimiento = rendimientoPorRepartidor.get(
          reprogramador.idRepartidor,
        );
        const flota = flotas.get(reprogramador.idFlota);
        const tasaATiempo = rendimiento?.tasaATiempo ?? 0;
        const promedioFlota =
          !flota || flota.paradasAsignadas === 0
            ? 0
            : redondear(
                (flota.paradasEnTiempo / flota.paradasAsignadas) *
                  100,
              );

        return {
          idRepartidor: reprogramador.idRepartidor,
          repartidor: reprogramador.repartidor,
          idFlota: reprogramador.idFlota,
          flota: reprogramador.flota,
          reprogramaciones: reprogramador.reprogramaciones,
          rutasAsignadas: rendimiento?.rutasAsignadas ?? 0,
          paradasAsignadas: rendimiento?.paradasAsignadas ?? 0,
          paradasEnTiempo: rendimiento?.paradasEnTiempo ?? 0,
          tasaATiempo,
          promedioFlota,
          diferencia: redondear(tasaATiempo - promedioFlota),
        };
      })
      .sort(
        (a, b) =>
          b.reprogramaciones - a.reprogramaciones ||
          a.diferencia - b.diferencia ||
          a.repartidor.localeCompare(b.repartidor),
      );
  }
}
