import { Injectable } from '@nestjs/common';
import { Reporte } from '../../../domain/Reporte.js';
import type { ReporteRepositoryPort } from '../../../application/ports/ReporteRepositoryPort.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';

@Injectable()
export class PrismaReporteRepository implements ReporteRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async guardar(r: Reporte, idRuta: number): Promise<Reporte> {
    // Crear y asociar en una sola transacción: si falla la ruta, no queda un reporte huérfano.
    const row = await this.prisma.$transaction(async (tx) => {
      const creado = await tx.reporte.create({
        data: {
          fecha: r.fecha,
          Entregado: r.entregado,
          EnTiempo: r.enTiempo,
          descripcion: r.descripcion,
        },
      });
      await tx.ruta.update({
        where: { id: idRuta },
        data: { idReporte: creado.id },
      });
      return creado;
    });

    return Reporte.rehidratar({ id: row.id, fecha: row.fecha, entregado: row.Entregado, enTiempo: row.EnTiempo, descripcion: row.descripcion });
  }

    async buscarPorId(id: number): Promise<Reporte | null> {
    const row = await this.prisma.reporte.findUnique({ where: { id } });
    if (!row) return null;
    return Reporte.rehidratar({ 
      id: row.id, fecha: row.fecha, entregado: row.Entregado, enTiempo: row.EnTiempo, descripcion: row.descripcion 
    });
  }

  async listarPorCoordinador(): Promise<Reporte[]> {
    const rows = await this.prisma.reporte.findMany();
    return rows.map(row => Reporte.rehidratar({ 
      id: row.id, fecha: row.fecha, entregado: row.Entregado, enTiempo: row.EnTiempo, descripcion: row.descripcion 
    }));
  }

  async listarPorRepartidor(idRepartidor: number): Promise<any[]> {
    return this.prisma.reporte.findMany({
      where: { rutasConReporte: { some: { realizada: { idRepartidor } } } },
      include: { rutasConReporte: true }
    });
  }
}