import {
  EstadoPedido,
  EstadoRuta,
  type PrismaClient,
} from '../../src/generated/prisma/client.js';
import type { Coordenadas } from '../../src/geo/geo.types.js';
import {
  haversineKm,
  tiempoEstimadoMin,
} from '../../src/geo/geo.utils.js';
import {
  centrosHabana,
  pedidosHabana,
  rutasHabana,
  zonasHabana,
} from './data/habana.js';

const CORREO_LOGISTICO = 'logic@deliveryroutes.com';
const CORREO_SUPERVISOR = 'superv@deliveryroutes.com';

async function idUsuarioPorCorreo(
  prisma: PrismaClient,
  correo: string,
): Promise<number> {
  const usuario = await prisma.usuario.findUnique({
    where: { correo },
    select: { id: true },
  });

  if (!usuario) {
    throw new Error(
      `No existe el usuario ${correo}. Ejecuta primero la creación de usuarios.`,
    );
  }

  return usuario.id;
}

/**
 * Creates the Havana zones used by both PostgreSQL and the Neo4j route graph.
 *
 * @param prisma Prisma client connected to the target database.
 */
export async function createZonasHabana(
  prisma: PrismaClient,
): Promise<void> {
  for (const zona of zonasHabana) {
    await prisma.zona.upsert({
      where: { id: zona.id },
      update: { nombre: zona.nombre },
      create: { id: zona.id, nombre: zona.nombre },
    });
  }

  console.log(`[habana] ${zonasHabana.length} zonas listas`);
}

/**
 * Creates the Havana distribution centers and links them to the seeded
 * coordinator, supervisor and zones.
 *
 * @param prisma Prisma client connected to the target database.
 * @returns Distribution center ids indexed by center name.
 */
export async function createCentrosHabana(
  prisma: PrismaClient,
): Promise<Map<string, number>> {
  const logisticoId = await idUsuarioPorCorreo(prisma, CORREO_LOGISTICO);
  const supervisorId = await idUsuarioPorCorreo(prisma, CORREO_SUPERVISOR);
  const centros = new Map<string, number>();

  for (const centro of centrosHabana) {
    const existente = await prisma.centroDeDistribucion.findFirst({
      where: { nombre: centro.nombre },
      select: { id: true },
    });

    const dataBase = {
      nombre: centro.nombre,
      programaLogistico: centro.programaLogistico,
      direccion: centro.direccion,
      latitud: centro.latitud,
      longitud: centro.longitud,
      coordinadorCrearRutas: { connect: { idUser: logisticoId } },
      coordinadorValidadRutas: { connect: { idUser: supervisorId } },
    };

    const guardado = existente
      ? await prisma.centroDeDistribucion.update({
          where: { id: existente.id },
          data: {
            ...dataBase,
            zonas: { set: centro.zonasIds.map((id) => ({ id })) },
          },
          select: { id: true },
        })
      : await prisma.centroDeDistribucion.create({
          data: {
            ...dataBase,
            zonas: { connect: centro.zonasIds.map((id) => ({ id })) },
          },
          select: { id: true },
        });

    centros.set(centro.nombre, guardado.id);
  }

  console.log(`[habana] ${centros.size} centros listos`);
  return centros;
}

/**
 * Creates pending Havana delivery orders with real streets and coordinates.
 *
 * @param prisma Prisma client connected to the target database.
 * @param centros Distribution center ids indexed by center name.
 */
export async function createPedidosHabana(
  prisma: PrismaClient,
  centros: Map<string, number>,
): Promise<void> {
  const logisticoId = await idUsuarioPorCorreo(prisma, CORREO_LOGISTICO);
  let creados = 0;
  let omitidos = 0;

  for (const pedido of pedidosHabana) {
    const idCentro = centros.get(pedido.centro);
    if (idCentro === undefined) {
      throw new Error(`No se encontró el centro ${pedido.centro}.`);
    }

    const fechaPrevista = new Date(pedido.fechaPrevista);
    const existente = await prisma.pedido.findFirst({
      where: {
        idCentro,
        idZona: pedido.idZona,
        direccion: pedido.direccion,
        destinatario: pedido.destinatario,
        fechaPrevista,
      },
      select: { id: true },
    });

    if (existente) {
      omitidos += 1;
      continue;
    }

    await prisma.pedido.create({
      data: {
        prioridad: pedido.prioridad,
        tipoEntrega: pedido.tipoEntrega,
        fechaPrevista,
        estado: EstadoPedido.Pendiente,
        destinatario: pedido.destinatario,
        direccion: pedido.direccion,
        latitud: pedido.latitud,
        longitud: pedido.longitud,
        idCentro,
        idCoordinador: logisticoId,
        idZona: pedido.idZona,
      },
    });
    creados += 1;
  }

  console.log(
    `[habana] pedidos creados: ${creados}, omitidos: ${omitidos}`,
  );
}

interface PedidoParaRuta {
  id: number;
  idZona: number;
  idRuta: number | null;
  tipoEntrega: string;
  latitud: number | null;
  longitud: number | null;
}

interface ParadaPlan {
  pedidoId: number;
  orden: number;
  distanciaDesdeAnteriorKm: number;
  tiempoEstimadoMin: number;
}

function planificarParadas(
  pedidos: Array<PedidoParaRuta & { latitud: number; longitud: number }>,
  centro: Coordenadas,
): ParadaPlan[] {
  const pendientes = [...pedidos];
  const plan: ParadaPlan[] = [];
  let actual = centro;
  let orden = 1;

  while (pendientes.length > 0) {
    let mejorIndice = 0;
    let mejorDistancia = Number.POSITIVE_INFINITY;

    for (const [indice, pedido] of pendientes.entries()) {
      const distancia = haversineKm(actual, {
        latitud: pedido.latitud,
        longitud: pedido.longitud,
      });
      if (distancia < mejorDistancia) {
        mejorDistancia = distancia;
        mejorIndice = indice;
      }
    }

    const [pedido] = pendientes.splice(mejorIndice, 1);
    if (!pedido) break;

    plan.push({
      pedidoId: pedido.id,
      orden,
      distanciaDesdeAnteriorKm:
        Math.round(mejorDistancia * 100) / 100,
      tiempoEstimadoMin: tiempoEstimadoMin(mejorDistancia),
    });

    actual = {
      latitud: pedido.latitud,
      longitud: pedido.longitud,
    };
    orden += 1;
  }

  return plan;
}

/**
 * Creates pending and rejected Havana routes so the supervisor and
 * coordinator flows can be tested without going through route generation.
 *
 * @param prisma Prisma client connected to the target database.
 * @param centros Distribution center ids indexed by center name.
 */
export async function createRutasHabana(
  prisma: PrismaClient,
  centros: Map<string, number>,
): Promise<void> {
  const logisticoId = await idUsuarioPorCorreo(prisma, CORREO_LOGISTICO);
  const supervisorId = await idUsuarioPorCorreo(prisma, CORREO_SUPERVISOR);
  let creadas = 0;
  let omitidas = 0;

  for (const ruta of rutasHabana) {
    const idCentro = centros.get(ruta.centro);
    if (idCentro === undefined) {
      throw new Error(`No se encontró el centro ${ruta.centro}.`);
    }

    const seleccionados: PedidoParaRuta[] = [];
    for (const destinatario of ruta.pedidos) {
      const pedido = await prisma.pedido.findFirst({
        where: { destinatario, idCentro },
        select: {
          id: true,
          idZona: true,
          idRuta: true,
          tipoEntrega: true,
          latitud: true,
          longitud: true,
        },
      });

      if (!pedido) {
        throw new Error(
          `No se encontró el pedido de ${destinatario} para la ruta ${ruta.clave}.`,
        );
      }

      seleccionados.push(pedido);
    }

    if (seleccionados.some((pedido) => pedido.idRuta !== null)) {
      omitidas += 1;
      continue;
    }

    const sinCoordenadas = seleccionados.filter(
      (pedido) => pedido.latitud === null || pedido.longitud === null,
    );
    if (sinCoordenadas.length > 0) {
      throw new Error(
        `La ruta ${ruta.clave} tiene pedidos sin coordenadas.`,
      );
    }

    const centro = await prisma.centroDeDistribucion.findUnique({
      where: { id: idCentro },
      select: { latitud: true, longitud: true },
    });
    if (centro?.latitud == null || centro.longitud == null) {
      throw new Error(`El centro ${ruta.centro} no tiene coordenadas.`);
    }

    const pedidosConCoordenadas = seleccionados as Array<
      PedidoParaRuta & { latitud: number; longitud: number }
    >;
    const plan = planificarParadas(pedidosConCoordenadas, {
      latitud: centro.latitud,
      longitud: centro.longitud,
    });
    const zonas = [
      ...new Set(seleccionados.map((pedido) => pedido.idZona)),
    ];
    const clasificados = seleccionados.filter(
      (pedido) => pedido.tipoEntrega !== 'Sin_Clasificar',
    ).length;

    await prisma.$transaction(
      async (tx) => {
        const creada = await tx.ruta.create({
          data: {
            estado: EstadoRuta.Pendiente,
            fechaRealizacion: new Date(ruta.fechaRealizacion),
            proporcionPedidosTipoEntrega: Math.max(
              1,
              Math.round((clasificados / seleccionados.length) * 100),
            ),
            cantidadTotalPedidos: seleccionados.length,
            idLogistico: logisticoId,
            zonasCubiertas: {
              connect: zonas.map((id) => ({ id })),
            },
            pedidos: {
              connect: seleccionados.map((pedido) => ({ id: pedido.id })),
            },
          },
      },
    );

      for (const parada of plan) {
        await tx.parada.create({
          data: {
            orden: parada.orden,
            distanciaDesdeAnteriorKm:
              parada.distanciaDesdeAnteriorKm,
            tiempoEstimadoMin: parada.tiempoEstimadoMin,
            pedidoAsociados: { connect: { id: parada.pedidoId } },
            rutas: { connect: { id: creada.id } },
          },
        });
      }

      if (ruta.validacion) {
        await tx.validar.create({
          data: {
            idRuta: creada.id,
            idSupervisor: supervisorId,
            fecha: new Date(ruta.validacion.fecha),
            observaciones: ruta.validacion.observaciones,
            aprobadoRechazado:
              ruta.validacion.aprobadoRechazado,
          },
        });
      }
    },

    {
      maxWait: 10000, // 10s
      timeout: 30000, // 30s
    }
  );

    creadas += 1;
  }

  console.log(
    `[habana] rutas creadas: ${creadas}, omitidas: ${omitidas}`,
  );
}
