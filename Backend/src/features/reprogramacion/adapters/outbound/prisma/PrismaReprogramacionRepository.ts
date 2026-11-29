import { Injectable } from '@nestjs/common';
import { Reprogramacion } from '../../../domain/Reprogramacion.js';
import type { ReprogramacionRepositoryPort } from '../../../application/ports/ReprogramacionRepositoryPort.js';
import { PrismaService } from '../../../../../prismaModule/prisma.service.js';

@Injectable()
export class PrismaReprogramacionRepository implements ReprogramacionRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async guardar(r: Reprogramacion): Promise<Reprogramacion> {
    let row;
    if (r.id === null) {
      row = await this.prisma.reprogramar.create({
        data: {
          idCoordinador: r.idCoordinador,
          idRepartidor: r.idRepartidor,
          idPedido: r.idPedido,
          fechaSolicitada: r.fechaSolicitada,
          // Para que no de error debemos cambiar en la base de datos 
          //el modelo de Reprogramar para que acepte null en estos atributos
          fechaResultado: r.fechaResultado,
          resultado: r.resultado,
        },
      });
    } else {
      row = await this.prisma.reprogramar.update({
        where: { id: r.id },
        data: {
          fechaResultado: r.fechaResultado,
          resultado: r.resultado,
        },
      });
    }
    return Reprogramacion.rehidratar({
      id: row.id, idCoordinador: row.idCoordinador, idRepartidor: row.idRepartidor,
      idPedido: row.idPedido, fechaSolicitada: row.fechaSolicitada,
      fechaResultado: r.fechaResultado, resultado: r.resultado,
    });
  }

  async buscarPorId(id: number): Promise<Reprogramacion | null> {
    const row = await this.prisma.reprogramar.findUnique({ where: { id } });
    if (!row) return null;
    return Reprogramacion.rehidratar({
      id: row.id, idCoordinador: row.idCoordinador, idRepartidor: row.idRepartidor,
      idPedido: row.idPedido, fechaSolicitada: row.fechaSolicitada,
      fechaResultado: row.resultado !== false ? row.fechaResultado : null,
      resultado: row.resultado !== false ? row.resultado : null,
    });
  }

  async listar(): Promise<Reprogramacion[]> {
    const rows = await this.prisma.reprogramar.findMany();
    return rows.map(row => Reprogramacion.rehidratar({
      id: row.id, idCoordinador: row.idCoordinador, idRepartidor: row.idRepartidor,
      idPedido: row.idPedido, fechaSolicitada: row.fechaSolicitada,
      fechaResultado: row.fechaResultado, resultado: row.resultado,
    }));
  }
}