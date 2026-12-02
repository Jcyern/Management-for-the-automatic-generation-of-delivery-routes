import { BadRequestException, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prismaModule/prisma.service.js';
import { GrafoService } from '../grafo/grafo.service.js';
import { haversineKm, tiempoEstimadoMin } from '../geo/geo.utils.js';
import type { Coordenadas } from '../geo/geo.types.js';
import type { Criterio } from '../grafo/dto/camino.dto.js';
import { CreateRutaDto, UpdateRutaDto, AsignarRutaDto, IniciarRutaDto } from './dto/Ruta.dto.js';
import { EstadoRuta, Prisma } from '../generated/prisma/client.js';
import { RolEfectivo } from '../features/auth/domain/RolEfectivo.js';
import { AsignarRutaUseCase } from '../features/ruta/application/use-cases/AsignarRutaUseCase.js';

/** Identity and role of the user running a route operation. */
export interface RutaContexto {
  userId: number;
  rol: RolEfectivo;
}

const CONTEXTO_ADMIN: RutaContexto = {
  userId: 0,
  rol: RolEfectivo.ADMINISTRADOR,
};

interface RutaConCentros {
  pedidos: Array<{ idCentro: number }>;
  zonasCubiertas: Array<{ centros: Array<{ id: number }> }>;
}

interface PedidoGeneracion {
  id: number;
  idZona: number;
  idCentro: number;
  idRuta: number | null;
  tipoEntrega: string;
  latitud: number | null;
  longitud: number | null;
}

interface Tramo {
  distanciaKm: number;
  tiempoMin: number;
}

interface ParadaPlan {
  pedidoId: number;
  orden: number;
  distanciaDesdeAnteriorKm: number;
  tiempoEstimadoMin: number;
}

@Injectable()
export class RutaService {
  constructor(
    private prisma: PrismaService,
    private grafoService: GrafoService,
    private asignarRutaUseCase: AsignarRutaUseCase,
  ) {}

  /**
   * Crea una ruta generada automáticamente a partir de los pedidos indicados.
   *
   * Valida logístico, pedidos (existencia, mismo centro, sin ruta asignada y con
   * coordenadas), centro con coordenadas y reporte opcional. Calcula zonas
   * cubiertas y métricas de la ruta, y determina el orden de visita con una
   * heurística voraz (vecino más cercano) usando un motor híbrido: costos entre
   * zonas desde Neo4j y distancias Haversine para tramos desde el centro o
   * dentro de la misma zona (con fallback Haversine si no hay camino inter-zona).
   *
   * Persiste en una transacción la ruta, su vínculo con pedidos/zonas y una
   * parada nueva por pedido con orden y métricas desde la ubicación anterior.
   */
  async create(
    dto: CreateRutaDto,
    contexto: RutaContexto = CONTEXTO_ADMIN,
  ) {
    const criterio: Criterio = dto.criterio ?? 'distancia';
    const pedidosIds = [...new Set(dto.pedidosIds)];

    const [logistico, pedidos] = await Promise.all([
      this.prisma.logistico.findUnique({ where: { id: dto.idLogistico } }),
      this.prisma.pedido.findMany({
        where: { id: { in: pedidosIds } },
        select: {
          id: true,
          idZona: true,
          idCentro: true,
          idRuta: true,
          tipoEntrega: true,
          latitud: true,
          longitud: true,
        },
      }),
    ]);

    if (!logistico) throw new BadRequestException(`El logístico ${dto.idLogistico} no existe.`);

    if (pedidos.length !== pedidosIds.length) {
      const encontrados = new Set(pedidos.map((p) => p.id));
      const faltantes = pedidosIds.filter((id) => !encontrados.has(id));
      throw new BadRequestException(`Pedidos no encontrados: ${faltantes.join(', ')}.`);
    }

    const centros = [...new Set(pedidos.map((p) => p.idCentro))];
    if (centros.length !== 1) {
      throw new BadRequestException('No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.');
    }
    const idCentro = centros[0]!;
    if (dto.idCentro !== undefined && dto.idCentro !== idCentro) {
      throw new BadRequestException('El centro indicado no coincide con el centro de los pedidos.');
    }

    if (pedidos.some((p) => p.idRuta !== null)) {
      throw new BadRequestException('Algunos pedidos ya pertenecen a otra ruta.');
    }

    if (!this.esAdmin(contexto)) {
      if (dto.idLogistico !== contexto.userId) {
        throw new ForbiddenException(
          'Solo puedes generar rutas con tu propia cuenta de logístico.',
        );
      }
      await this.verificarAutorizacionCentro(idCentro, contexto.userId, contexto.rol);
    }

    const centro = await this.prisma.centroDeDistribucion.findUnique({ where: { id: idCentro } });
    if (!centro) throw new BadRequestException(`El centro ${idCentro} no existe.`);

    if (centro.latitud == null || centro.longitud == null) {
      throw new BadRequestException('El centro no tiene coordenadas. Actualiza su ubicación antes de generar rutas.');
    }
    const sinCoords = pedidos.filter((p) => p.latitud == null || p.longitud == null).map((p) => p.id);
    if (sinCoords.length > 0) {
      throw new BadRequestException(`Los pedidos sin coordenadas no pueden incluirse en la ruta: ${sinCoords.join(', ')}.`);
    }

    if (dto.idReporte !== undefined) {
      const reporte = await this.prisma.reporte.findUnique({ where: { id: dto.idReporte } });
      if (!reporte) throw new BadRequestException(`El reporte ${dto.idReporte} no existe.`);
      const rutaConReporte = await this.prisma.ruta.findFirst({ where: { idReporte: dto.idReporte } });
      if (rutaConReporte) throw new BadRequestException(`El reporte ${dto.idReporte} ya está asignado a la ruta ${rutaConReporte.id}.`);
    }

    const centroCoords: Coordenadas = { latitud: centro.latitud, longitud: centro.longitud };
    const zonasPedidos = [...new Set(pedidos.map((p) => p.idZona))];
    const costosZonas = await this.grafoService.matrizCostos(zonasPedidos, criterio);
    const costosMap = this.construirMapaCostos(costosZonas);

    const plan = this.ordenarPedidos(pedidos as PedidoGeneracion[], centroCoords, costosMap, criterio);

    const zonasCubiertas = zonasPedidos.map((id) => ({ id }));
    const cantidadTotalPedidos = pedidos.length;
    const clasificados = pedidos.filter((p) => p.tipoEntrega !== 'Sin_Clasificar').length;
    const proporcionPedidosTipoEntrega = Math.max(1, Math.round((clasificados / cantidadTotalPedidos) * 100));

    return this.prisma.$transaction(async (tx) => {
      const ruta = await tx.ruta.create({
        data: {
          fechaRealizacion: new Date(dto.fechaRealizacion),
          proporcionPedidosTipoEntrega,
          cantidadTotalPedidos,
          idLogistico: dto.idLogistico,
          ...(dto.idReporte !== undefined ? { idReporte: dto.idReporte } : {}),
          zonasCubiertas: { connect: zonasCubiertas },
          pedidos: { connect: pedidosIds.map((id) => ({ id })) },
        },
      });

      for (const parada of plan) {
        await tx.parada.create({
          data: {
            orden: parada.orden,
            distanciaDesdeAnteriorKm: parada.distanciaDesdeAnteriorKm,
            tiempoEstimadoMin: parada.tiempoEstimadoMin,
            pedidoAsociados: { connect: { id: parada.pedidoId } },
            rutas: { connect: { id: ruta.id } },
          },
        });
      }

      return tx.ruta.findUnique({
        where: { id: ruta.id },
        include: {
          logistico: true,
          zonasCubiertas: {
            include: { centros: { select: { id: true, nombre: true } } },
          },
          pedidos: true,
          paradas: { orderBy: { orden: 'asc' }, include: { pedidoAsociados: true } },
        },
      });
    });
  }

  /**
   * Lists routes visible to the user. Administrators see every route, while
   * other roles only see routes whose orders or zones belong to their centers.
   */
  async findAll(contexto: RutaContexto = CONTEXTO_ADMIN) {
    let where: Prisma.RutaWhereInput = {};
    if (!this.esAdmin(contexto)) {
      const ids = await this.centrosAutorizados(contexto.userId, contexto.rol);
      if (ids.length === 0) return [];
      where = {
        OR: [
          { pedidos: { some: { idCentro: { in: ids } } } },
          { zonasCubiertas: { some: { centros: { some: { id: { in: ids } } } } } },
        ],
      };
    }

    return this.prisma.ruta.findMany({
      where,
      include: {
        logistico: true,
        zonasCubiertas: { include: { centros: { select: { id: true, nombre: true } } } },
        pedidos: true,
        asignada: true,
        validada: true,
        realizada: true,
      },
      orderBy: { id: 'asc' },
    });
  }

  /**
   * Retrieves a route and enforces center or assignment visibility.
   */
  async findOne(id: number, contexto: RutaContexto = CONTEXTO_ADMIN) {
    const ruta = await this.cargarRuta(id);

    if (!this.esAdmin(contexto)) {
      if (contexto.rol === RolEfectivo.REPARTIDOR) {
        const esSuya =
          ruta.asignada?.idrepartidor === contexto.userId ||
          ruta.realizada?.idRepartidor === contexto.userId;
        if (!esSuya) {
          throw new ForbiddenException(
            'No estás autorizado para consultar esta ruta.',
          );
        }
        return ruta;
      }

      await this.asegurarCentroDeRuta(ruta, contexto.userId, contexto.rol);
    }

    return ruta;
  }

  /**
   * Overwrites a route when the user is an administrator, the supervisor that
   * validated it, or the coordinator that created it after a rejection.
   * Coordinator edits clear the previous rejection so the route can be
   * validated again. New orders must still belong to the route center and must
   * not be assigned to another route.
   */
  async update(
    id: number,
    dto: UpdateRutaDto,
    contexto: RutaContexto = CONTEXTO_ADMIN,
  ) {
    const ruta = await this.cargarRuta(id);
    const reiniciarValidacion = this.asegurarPuedeModificarRuta(ruta, contexto);

    if (!this.esAdmin(contexto)) {
      await this.asegurarCentroDeRuta(ruta, contexto.userId, contexto.rol);
    }

    const { zonasIds, pedidosIds, fechaRealizacion, idReporte, ...data } = dto;

    // Si se asigna un reporte, debe existir y no estar usado por otra ruta.
    if (idReporte !== undefined) {
      const reporte = await this.prisma.reporte.findUnique({ where: { id: idReporte } });
      if (!reporte) throw new BadRequestException(`El reporte ${idReporte} no existe.`);

      const rutaConReporte = await this.prisma.ruta.findFirst({ where: { idReporte, NOT: { id } } });
      if (rutaConReporte) throw new BadRequestException(`El reporte ${idReporte} ya está asignado a la ruta ${rutaConReporte.id}.`);
    }

    let cantidadTotalPedidos = ruta.cantidadTotalPedidos;
    let proporcionPedidosTipoEntrega = ruta.proporcionPedidosTipoEntrega;

    if (pedidosIds) {
      const pedidos = await this.pedidosParaRuta(pedidosIds, id, ruta);
      cantidadTotalPedidos = pedidos.length;
      proporcionPedidosTipoEntrega = this.calcularProporcionClasificados(pedidos);
    }

    return this.prisma.$transaction(async (tx) => {
      const actualizada = await tx.ruta.update({
        where: { id },
        data: {
          ...data,
          ...(idReporte !== undefined ? { idReporte } : {}),
          ...(fechaRealizacion ? { fechaRealizacion: new Date(fechaRealizacion) } : {}),
          ...(zonasIds ? { zonasCubiertas: { set: zonasIds.map(id => ({ id })) } } : {}),
          ...(pedidosIds
            ? {
                pedidos: { set: pedidosIds.map(pedidoId => ({ id: pedidoId })) },
                cantidadTotalPedidos,
                proporcionPedidosTipoEntrega,
              }
            : {}),
        },
        include: {
          logistico: true,
          zonasCubiertas: { include: { centros: { select: { id: true, nombre: true } } } },
          pedidos: true,
        }
      });

      if (reiniciarValidacion) {
        await tx.validar.deleteMany({ where: { idRuta: id } });
      }

      return actualizada;
    });
  }

  /**
   * Deletes a route and its dependent assignments, validations and stops.
   *
   * Administrators may remove assigned routes as an override. Other users must
   * be the supervisor that validated the route or the coordinator that created
   * a rejected route, and may not delete it while it is assigned or running.
   */
  async remove(id: number, contexto: RutaContexto = CONTEXTO_ADMIN) {
    const ruta = await this.cargarRuta(id);
    const esAdmin = this.esAdmin(contexto);

    if (!esAdmin) {
      const esSupervisorValidador =
        contexto.rol === RolEfectivo.SUPERVISOR &&
        ruta.validada?.idSupervisor === contexto.userId;
      const esCoordinadorCreadorRechazado =
        contexto.rol === RolEfectivo.LOGISTICO &&
        ruta.idLogistico === contexto.userId &&
        ruta.validada !== null &&
        !ruta.validada.aprobadoRechazado;

      if (!esSupervisorValidador && !esCoordinadorCreadorRechazado) {
        throw new ForbiddenException(
          'Solo un administrador, el supervisor que validó la ruta o el coordinador creador de una ruta rechazada puede eliminarla.',
        );
      }

      await this.asegurarCentroDeRuta(ruta, contexto.userId, contexto.rol);

      if (ruta.asignada || ruta.realizada) {
        throw new ForbiddenException(
          'No se puede eliminar una ruta asignada o en ejecución. Contacta a un administrador.',
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.asignar.deleteMany({ where: { idRuta: id } });
      await tx.validar.deleteMany({ where: { idRuta: id } });
      await tx.realizar.deleteMany({ where: { idRuta: id } });

      const paradaIds = ruta.paradas.map((parada) => parada.id);

      await tx.ruta.update({
        where: { id },
        data: {
          pedidos: { disconnect: ruta.pedidos.map((pedido) => ({ id: pedido.id })) },
          paradas: { disconnect: paradaIds.map((paradaId) => ({ id: paradaId })) },
          zonasCubiertas: { set: [] },
        },
      });

      if (paradaIds.length > 0) {
        const paradasEnUso = await tx.parada.findMany({
          where: { id: { in: paradaIds }, rutas: { some: {} } },
          select: { id: true },
        });
        const idsEnUso = new Set(paradasEnUso.map((parada) => parada.id));
        const idsLibres = paradaIds.filter((paradaId) => !idsEnUso.has(paradaId));
        if (idsLibres.length > 0) {
          await tx.parada.deleteMany({ where: { id: { in: idsLibres } } });
        }
      }

      return tx.ruta.delete({ where: { id } });
    });
  }

  async asignarRuta(
    idRuta: number,
    dto: AsignarRutaDto,
    idCoordinador: number,
    rol: RolEfectivo = RolEfectivo.ADMINISTRADOR,
  ) {
    const ruta = await this.cargarRuta(idRuta);

    if (!this.esAdmin({ userId: idCoordinador, rol })) {
      await this.asegurarCentroDeRuta(ruta, idCoordinador, rol);
    }

    if (ruta.estado !== EstadoRuta.Pendiente) {
      throw new BadRequestException('Solo se pueden asignar rutas en estado Pendiente.');
    }
    if (ruta.validada && !ruta.validada.aprobadoRechazado) {
      throw new BadRequestException('No se puede asignar una ruta rechazada.');
    }

    return this.asignarRutaUseCase.execute({
      idRuta,
      idRepartidor: dto.idRepartidor,
      idCoordinador,
      fecha: new Date(dto.fecha),
      idRepartidorAsignado: ruta.asignada?.idrepartidor ?? null,
    });
  }

  async iniciarRuta(idRuta: number, dto: IniciarRutaDto, idRepartidor: number) {
    const ruta = await this.cargarRuta(idRuta);

    if (ruta.estado !== EstadoRuta.Pendiente) {
      throw new BadRequestException('La ruta no está en estado Pendiente.');
    }
    if (!ruta.validada || !ruta.validada.aprobadoRechazado) {
      throw new BadRequestException('No se puede iniciar una ruta que no ha sido aprobada.');
    }
    if (!ruta.asignada || ruta.asignada.idrepartidor !== idRepartidor) {
      throw new BadRequestException('Esta ruta no está asignada a ti.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.realizar.create({
        data: {
          idRuta: idRuta,
          idRepartidor: idRepartidor,
          idVehiculo: dto.idVehiculo,
        }
      });
      return tx.ruta.update({
        where: { id: idRuta },
        data: { estado: EstadoRuta.En_Curso }
      });
    });
  }

  async terminarRuta(idRuta: number, idRepartidor: number) {
    const ruta = await this.cargarRuta(idRuta);

    if (ruta.estado !== EstadoRuta.En_Curso) {
      throw new BadRequestException('La ruta no está En_Curso.');
    }
    if (!ruta.realizada || ruta.realizada.idRepartidor !== idRepartidor) {
      throw new BadRequestException('No eres el repartidor de esta ruta.');
    }

    return this.prisma.ruta.update({
      where: { id: idRuta },
      data: { estado: EstadoRuta.Terminada }
    });
  }

  private async verificarAutorizacionCentro(
    centroId: number,
    userId: number,
    rol?: RolEfectivo,
  ) {
    const centroAutorizado = await this.prisma.centroDeDistribucion.findFirst({
      where: {
        id: centroId,
        ...this.filtroCentrosPorRol(userId, rol),
      },
    });

    if (!centroAutorizado) {
      throw new ForbiddenException(
        'No estás autorizado para ver las rutas de este centro de distribución.'
      );
    }
  }

  private filtroCentrosPorRol(userId: number, rol?: RolEfectivo) {
    if (rol === RolEfectivo.SUPERVISOR) {
      return {
        coordinadorValidadRutas: { some: { idUser: userId } },
      };
    }
    if (rol === RolEfectivo.LOGISTICO) {
      return {
        coordinadorCrearRutas: { some: { idUser: userId } },
      };
    }
    return {
      OR: [
        { coordinadorCrearRutas: { some: { idUser: userId } } },
        { coordinadorValidadRutas: { some: { idUser: userId } } },
      ],
    };
  }

  async findByCentro(
    idCentro: number,
    userId: number,
    rol: RolEfectivo = RolEfectivo.LOGISTICO,
  ) {
    if (!this.esAdmin({ userId, rol })) {
      await this.verificarAutorizacionCentro(idCentro, userId, rol);
    }

    const rutas = await this.prisma.ruta.findMany({
      where: {
        OR: [
          { pedidos: { some: { idCentro } } },
          { zonasCubiertas: { some: { centros: { some: { id: idCentro } } } } },
        ],
      },
      include: {
        logistico: true,
        zonasCubiertas: { include: { centros: { select: { id: true, nombre: true } } } },
        pedidos: true,
        asignada: true,
        validada: true,
        realizada: true,
      }
    });

    return rutas.map(ruta => ({
      ...ruta,
      creadoPorOtroCoordinador: ruta.idLogistico !== userId
    }));
  }

  /** Loads a route with every relation needed by authorization rules. */
  private async cargarRuta(id: number) {
    const ruta = await this.prisma.ruta.findUnique({
      where: { id },
      include: {
        logistico: true,
        zonasCubiertas: { include: { centros: { select: { id: true, nombre: true } } } },
        pedidos: true,
        paradas: {
          orderBy: { orden: 'asc' },
          include: { pedidoAsociados: true },
        },
        asignada: true,
        validada: true,
        realizada: true,
      },
    });
    if (!ruta) throw new NotFoundException(`Ruta ${id} no encontrada`);
    return ruta;
  }

  private esAdmin(contexto: RutaContexto): boolean {
    return contexto.rol === RolEfectivo.ADMINISTRADOR;
  }

  private async centrosAutorizados(
    userId: number,
    rol?: RolEfectivo,
  ): Promise<number[]> {
    const centros = await this.prisma.centroDeDistribucion.findMany({
      where: this.filtroCentrosPorRol(userId, rol),
      select: { id: true },
    });
    return centros.map((centro) => centro.id);
  }

  private centrosDeRuta(ruta: RutaConCentros): number[] {
    const ids = new Set<number>();
    for (const pedido of ruta.pedidos) ids.add(pedido.idCentro);
    for (const zona of ruta.zonasCubiertas) {
      for (const centro of zona.centros) ids.add(centro.id);
    }
    return [...ids];
  }

  private async asegurarCentroDeRuta(
    ruta: RutaConCentros,
    userId: number,
    rol?: RolEfectivo,
  ): Promise<void> {
    const autorizados = await this.centrosAutorizados(userId, rol);
    const centros = this.centrosDeRuta(ruta);
    const autorizado = centros.some((centro) => autorizados.includes(centro));

    if (!autorizado) {
      throw new ForbiddenException(
        'No estás autorizado para operar rutas de este centro de distribución.',
      );
    }
  }

  private asegurarPuedeModificarRuta(
    ruta: {
      idLogistico: number;
      validada: {
        idSupervisor: number;
        aprobadoRechazado: boolean;
      } | null;
    },
    contexto: RutaContexto,
  ): boolean {
    if (this.esAdmin(contexto)) return false;

    const esSupervisorValidador =
      contexto.rol === RolEfectivo.SUPERVISOR &&
      ruta.validada?.idSupervisor === contexto.userId;
    if (esSupervisorValidador) return false;

    const esCoordinadorCreadorRechazado =
      contexto.rol === RolEfectivo.LOGISTICO &&
      ruta.idLogistico === contexto.userId &&
      ruta.validada !== null &&
      !ruta.validada.aprobadoRechazado;
    if (esCoordinadorCreadorRechazado) return true;

    throw new ForbiddenException(
      'Solo un administrador, el supervisor que validó la ruta o el coordinador creador de una ruta rechazada puede modificarla.',
    );
  }

  private async pedidosParaRuta(
    pedidosIds: number[],
    idRuta: number,
    ruta: RutaConCentros,
  ): Promise<Array<{ id: number; idCentro: number; tipoEntrega: string }>> {
    const ids = [...new Set(pedidosIds)];
    const pedidos = await this.prisma.pedido.findMany({
      where: { id: { in: ids } },
      select: { id: true, idCentro: true, idRuta: true, tipoEntrega: true },
    });

    if (pedidos.length !== ids.length) {
      const encontrados = new Set(pedidos.map((pedido) => pedido.id));
      const faltantes = ids.filter((id) => !encontrados.has(id));
      throw new BadRequestException(`Pedidos no encontrados: ${faltantes.join(', ')}.`);
    }

    if (pedidos.some((pedido) => pedido.idRuta !== null && pedido.idRuta !== idRuta)) {
      throw new BadRequestException('Algunos pedidos ya pertenecen a otra ruta.');
    }

    const centros = [...new Set(pedidos.map((pedido) => pedido.idCentro))];
    if (centros.length !== 1) {
      throw new BadRequestException(
        'No se pueden mezclar pedidos de diferentes centros de distribución en una misma ruta.',
      );
    }

    const centrosRuta = this.centrosDeRuta(ruta);
    if (centrosRuta.length > 0 && !centrosRuta.includes(centros[0]!)) {
      throw new BadRequestException(
        'Los pedidos deben pertenecer al mismo centro de distribución de la ruta.',
      );
    }

    return pedidos;
  }

  private calcularProporcionClasificados(
    pedidos: Array<{ tipoEntrega: string }>,
  ): number {
    const clasificados = pedidos.filter(
      (pedido) => pedido.tipoEntrega !== 'Sin_Clasificar',
    ).length;
    return Math.max(1, Math.round((clasificados / pedidos.length) * 100));
  }

  async getMisRutas(idRepartidor: number) {
    return this.prisma.ruta.findMany({
      where: {
        OR: [
          { asignada: { idrepartidor: idRepartidor } },
          { realizada: { idRepartidor: idRepartidor } }
        ]
      },
      include: {
        paradas: { orderBy: { orden: 'asc' } },
        pedidos: true,
        validada: true,
        realizada: true,
      }
    });
  }

  /** Indexa los costos inter-zona en un mapa simétrico para consulta O(1). */
  private construirMapaCostos(costos: Array<{ origen: number; destino: number; costo: number; distanciaKm: number; tiempoMin: number }>): Map<string, { costo: number; distanciaKm: number; tiempoMin: number }> {
    const mapa = new Map<string, { costo: number; distanciaKm: number; tiempoMin: number }>();
    for (const c of costos) {
      const valor = { costo: c.costo, distanciaKm: c.distanciaKm, tiempoMin: c.tiempoMin };
      mapa.set(`${c.origen}-${c.destino}`, valor);
      mapa.set(`${c.destino}-${c.origen}`, valor);
    }
    return mapa;
  }

  /**
   * Calcula el costo y las métricas de un tramo hacia un pedido.
   * Usa Haversine desde el centro o dentro de la misma zona; entre zonas
   * distintas usa el costo del grafo y recurre a Haversine si no existe camino.
   */
  private tramoEntre(
    desde: { coords: Coordenadas; idZona: number | null; esCentro: boolean },
    hasta: PedidoGeneracion,
    costosZonas: Map<string, { costo: number; distanciaKm: number; tiempoMin: number }>,
    criterio: Criterio,
  ): { costo: number } & Tramo {
    const hastaCoords: Coordenadas = { latitud: hasta.latitud!, longitud: hasta.longitud! };
    const usarHaversine = desde.esCentro || desde.idZona === null || desde.idZona === hasta.idZona;

    if (usarHaversine) {
      const distanciaKm = haversineKm(desde.coords, hastaCoords);
      const tiempoMin = tiempoEstimadoMin(distanciaKm);
      return {
        costo: criterio === 'distancia' ? distanciaKm : tiempoMin,
        distanciaKm,
        tiempoMin,
      };
    }

    const key = `${desde.idZona}-${hasta.idZona}`;
    const interZona = costosZonas.get(key);
    if (interZona) {
      return {
        costo: interZona.costo,
        distanciaKm: interZona.distanciaKm,
        tiempoMin: Math.max(1, Math.round(interZona.tiempoMin)),
      };
    }

    // Fallback: si Neo4j no tiene camino entre zonas, usa Haversine
    const distanciaKm = haversineKm(desde.coords, hastaCoords);
    const tiempoMinVal = tiempoEstimadoMin(distanciaKm);
    return {
      costo: criterio === 'distancia' ? distanciaKm : tiempoMinVal,
      distanciaKm,
      tiempoMin: tiempoMinVal,
    };
  }

  /**
   * Ordena los pedidos con una heurística de vecino más cercano partiendo del
   * centro y construye el plan de paradas con su orden y métricas acumulables
   * respecto a la ubicación anterior.
   */
  private ordenarPedidos(
    pedidos: PedidoGeneracion[],
    centroCoords: Coordenadas,
    costosZonas: Map<string, { costo: number; distanciaKm: number; tiempoMin: number }>,
    criterio: Criterio,
  ): ParadaPlan[] {
    const restantes = [...pedidos];
    const plan: ParadaPlan[] = [];
    let actual: { coords: Coordenadas; idZona: number | null; esCentro: boolean } = {
      coords: centroCoords,
      idZona: null,
      esCentro: true,
    };
    let orden = 1;

    while (restantes.length > 0) {
      let mejorIdx = 0;
      let mejorTramo = this.tramoEntre(actual, restantes[0]!, costosZonas, criterio);

      for (let i = 1; i < restantes.length; i++) {
        const tramo = this.tramoEntre(actual, restantes[i]!, costosZonas, criterio);
        if (tramo.costo < mejorTramo.costo) {
          mejorTramo = tramo;
          mejorIdx = i;
        }
      }

      const elegido = restantes.splice(mejorIdx, 1)[0]!;
      plan.push({
        pedidoId: elegido.id,
        orden,
        distanciaDesdeAnteriorKm: Math.round(mejorTramo.distanciaKm * 1000) / 1000,
        tiempoEstimadoMin: mejorTramo.tiempoMin,
      });
      actual = {
        coords: { latitud: elegido.latitud!, longitud: elegido.longitud! },
        idZona: elegido.idZona,
        esCentro: false,
      };
      orden++;
    }

    return plan;
  }
}