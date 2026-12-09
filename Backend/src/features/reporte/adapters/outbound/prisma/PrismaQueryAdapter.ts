import { Injectable } from '@nestjs/common';
import type { ReporteQueryPort } from '../../../application/ports/ReporteQueryPort.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';

@Injectable()
export class PrismaReporteQueryAdapter implements ReporteQueryPort {
  constructor(private readonly prisma: PrismaService) {}

  async rutasPorCentro(idCentro: number) {
    return this.prisma.ruta.findMany({
      where: { logistico: { coordinador: { centrosCrearRuta: { some: { id: idCentro } } } } },
      include: { logistico: true, pedidos: true }
    });
  }

  async pedidosMasGestionados(idCentro: number) {
    return this.prisma.pedido.groupBy({
      by: ['prioridad', 'idZona'],
      where: { idCentro },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10
    });
  }

  async rutasValidadas(idSupervisor: number) {
    return this.prisma.validar.findMany({
      where: { idSupervisor },
      include: { ruta: true }
    });
  }

  async desempenoRepartidor(idRepartidor: number) {
    const reportes = await this.prisma.reporte.findMany({
      where: { rutasConReporte: { some: { realizada: { idRepartidor } } } }
    });
    const total = reportes.length;
    const aTiempo = reportes.filter(r => r.EnTiempo).length;
    return { total, aTiempo, tasa: total === 0 ? 0 : (aTiempo / total) * 100 };
  }

  async topIncumplimiento() {
    // Consulta para pedidos Fallidos o con reprogramaciones
    return this.prisma.pedido.findMany({
      where: { OR: [{ estado: 'Fallido' }, { reprogramaciones: { some: {} } }] },
      include: { centro: true, coordinador: true, _count: { select: { reprogramaciones: true } } },
      take: 10,
      orderBy: { reprogramaciones: { _count: 'desc' } }
    });
  }

  async comparacionReprogramadores() {
    // Agrupación de reprogramaciones por repartidor
    return this.prisma.reprogramar.groupBy({
      by: ['idRepartidor'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } }
    });
  }
}