import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { capitalizeCase } from '../../src/common/text.js';
import { localSnapshot } from './data/localSnapshot.js';

function fecha(iso: string): Date {
  return new Date(iso);
}

function fechaNullable(iso: string | null): Date | null {
  return iso === null ? null : new Date(iso);
}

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

async function idFlotaPorNombre(
  prisma: PrismaClient,
  nombre: string,
): Promise<number> {
  const nombreNormalizado = capitalizeCase(nombre);
  const flota = await prisma.flota.findFirst({
    where: {
      nombre: {
        equals: nombreNormalizado,
        mode: 'insensitive',
      },
    },
    select: { id: true },
  });

  if (!flota) {
    throw new Error(
      `No existe la flota "${nombreNormalizado}". Ejecuta primero la creación de flotas.`,
    );
  }

  return flota.id;
}

async function createZonas(prisma: PrismaClient): Promise<void> {
  for (const zona of localSnapshot.zonas) {
    await prisma.zona.upsert({
      where: { id: zona.id },
      update: { nombre: zona.nombre },
      create: { id: zona.id, nombre: zona.nombre },
    });
  }

  console.log(`[snapshot] zonas listas: ${localSnapshot.zonas.length}`);
}

async function createCentros(prisma: PrismaClient): Promise<void> {
  for (const centro of localSnapshot.centros) {
    const crearRutas = await Promise.all(
      centro.crearRutasCorreos.map((correo) =>
        idUsuarioPorCorreo(prisma, correo),
      ),
    );
    const validarRutas = await Promise.all(
      centro.validarRutasCorreos.map((correo) =>
        idUsuarioPorCorreo(prisma, correo),
      ),
    );
    const repartidores = await Promise.all(
      centro.repartidoresCorreos.map((correo) =>
        idUsuarioPorCorreo(prisma, correo),
      ),
    );

    const zonas = centro.zonasIds.map((id) => ({ id }));
    const coordinadoresCrear = crearRutas.map((idUser) => ({ idUser }));
    const coordinadoresValidar = validarRutas.map((idUser) => ({ idUser }));
    const idsRepartidores = repartidores.map((idUser) => ({ idUser }));

    const datosBase = {
      nombre: centro.nombre,
      programaLogistico: centro.programaLogistico,
      direccion: centro.direccion,
      latitud: centro.latitud,
      longitud: centro.longitud,
    };

    await prisma.centroDeDistribucion.upsert({
      where: { id: centro.id },
      update: {
        ...datosBase,
        zonas: { set: zonas },
        coordinadorCrearRutas: { set: coordinadoresCrear },
        coordinadorValidadRutas: { set: coordinadoresValidar },
        repartidores: { set: idsRepartidores },
      },
      create: {
        id: centro.id,
        ...datosBase,
        ...(zonas.length > 0 ? { zonas: { connect: zonas } } : {}),
        ...(coordinadoresCrear.length > 0
          ? { coordinadorCrearRutas: { connect: coordinadoresCrear } }
          : {}),
        ...(coordinadoresValidar.length > 0
          ? { coordinadorValidadRutas: { connect: coordinadoresValidar } }
          : {}),
        ...(idsRepartidores.length > 0
          ? { repartidores: { connect: idsRepartidores } }
          : {}),
      },
    });
  }

  console.log(`[snapshot] centros listos: ${localSnapshot.centros.length}`);
}

async function createVehiculos(prisma: PrismaClient): Promise<void> {
  for (const vehiculo of localSnapshot.vehiculos) {
    const flotaID = await idFlotaPorNombre(prisma, vehiculo.flota);

    await prisma.vehiculo.upsert({
      where: { id: vehiculo.id },
      update: { capacidad: vehiculo.capacidad, flotaID },
      create: {
        id: vehiculo.id,
        capacidad: vehiculo.capacidad,
        flotaID,
      },
    });
  }

  console.log(
    `[snapshot] vehículos listos: ${localSnapshot.vehiculos.length}`,
  );
}

async function createRutas(prisma: PrismaClient): Promise<void> {
  for (const ruta of localSnapshot.rutas) {
    const idLogistico = await idUsuarioPorCorreo(
      prisma,
      ruta.logisticoCorreo,
    );
    const zonas = ruta.zonasIds.map((id) => ({ id }));

    const datos = {
      estado: ruta.estado,
      fechaRealizacion: fecha(ruta.fechaRealizacion),
      proporcionPedidosTipoEntrega: ruta.proporcionPedidosTipoEntrega,
      cantidadTotalPedidos: ruta.cantidadTotalPedidos,
      idLogistico,
      idVehiculo: ruta.idVehiculo,
      idReporte: ruta.idReporte,
    };

    await prisma.ruta.upsert({
      where: { id: ruta.id },
      update: {
        ...datos,
        zonasCubiertas: { set: zonas },
      },
      create: {
        id: ruta.id,
        ...datos,
        ...(zonas.length > 0
          ? { zonasCubiertas: { connect: zonas } }
          : {}),
      },
    });
  }

  console.log(`[snapshot] rutas listas: ${localSnapshot.rutas.length}`);
}

async function createParadas(prisma: PrismaClient): Promise<void> {
  for (const parada of localSnapshot.paradas) {
    const rutas = parada.rutasIds.map((id) => ({ id }));

    const datos = {
      estadoEjecucion: parada.estadoEjecucion,
      observacionEntrega: parada.observacionEntrega,
      orden: parada.orden,
      distanciaDesdeAnteriorKm: parada.distanciaDesdeAnteriorKm,
      tiempoEstimadoMin: parada.tiempoEstimadoMin,
    };

    await prisma.parada.upsert({
      where: { id: parada.id },
      update: {
        ...datos,
        rutas: { set: rutas },
      },
      create: {
        id: parada.id,
        ...datos,
        ...(rutas.length > 0 ? { rutas: { connect: rutas } } : {}),
      },
    });
  }

  console.log(
    `[snapshot] paradas listas: ${localSnapshot.paradas.length}`,
  );
}

async function createPedidos(prisma: PrismaClient): Promise<void> {
  for (const pedido of localSnapshot.pedidos) {
    const idCoordinador = await idUsuarioPorCorreo(
      prisma,
      pedido.coordinadorCorreo,
    );

    const datos = {
      idCentro: pedido.idCentro,
      idZona: pedido.idZona,
      idCoordinador,
      destinatario: pedido.destinatario,
      direccion: pedido.direccion,
      fechaPrevista: fecha(pedido.fechaPrevista),
      fechaEntrega: fechaNullable(pedido.fechaEntrega),
      idParada: pedido.idParada,
      idRuta: pedido.idRuta,
      prioridad: pedido.prioridad,
      tipoEntrega: pedido.tipoEntrega,
      estado: pedido.estado,
      latitud: pedido.latitud,
      longitud: pedido.longitud,
    };

    await prisma.pedido.upsert({
      where: { id: pedido.id },
      update: datos,
      create: {
        id: pedido.id,
        ...datos,
      },
    });
  }

  console.log(
    `[snapshot] pedidos listos: ${localSnapshot.pedidos.length}`,
  );
}

async function createValidaciones(prisma: PrismaClient): Promise<void> {
  for (const validacion of localSnapshot.validaciones) {
    const idSupervisor = await idUsuarioPorCorreo(
      prisma,
      validacion.supervisorCorreo,
    );
    const datos = {
      idSupervisor,
      fecha: fecha(validacion.fecha),
      observaciones: validacion.observaciones,
      aprobadoRechazado: validacion.aprobadoRechazado,
    };

    await prisma.validar.upsert({
      where: { idRuta: validacion.idRuta },
      update: datos,
      create: {
        idRuta: validacion.idRuta,
        ...datos,
      },
    });
  }

  console.log(
    `[snapshot] validaciones listas: ${localSnapshot.validaciones.length}`,
  );
}

async function createAsignaciones(prisma: PrismaClient): Promise<void> {
  for (const asignacion of localSnapshot.asignaciones) {
    const idcoordinador = await idUsuarioPorCorreo(
      prisma,
      asignacion.coordinadorCorreo,
    );
    const idrepartidor = await idUsuarioPorCorreo(
      prisma,
      asignacion.repartidorCorreo,
    );
    const datos = {
      idcoordinador,
      idrepartidor,
      fecha: fecha(asignacion.fecha),
    };

    await prisma.asignar.upsert({
      where: { idRuta: asignacion.idRuta },
      update: datos,
      create: {
        idRuta: asignacion.idRuta,
        ...datos,
      },
    });
  }

  console.log(
    `[snapshot] asignaciones listas: ${localSnapshot.asignaciones.length}`,
  );
}

async function createRealizaciones(prisma: PrismaClient): Promise<void> {
  for (const realizacion of localSnapshot.realizaciones) {
    const idRepartidor = await idUsuarioPorCorreo(
      prisma,
      realizacion.repartidorCorreo,
    );
    const datos = {
      idRepartidor,
      idVehiculo: realizacion.idVehiculo,
    };

    await prisma.realizar.upsert({
      where: { idRuta: realizacion.idRuta },
      update: datos,
      create: {
        idRuta: realizacion.idRuta,
        ...datos,
      },
    });
  }

  console.log(
    `[snapshot] realizaciones listas: ${localSnapshot.realizaciones.length}`,
  );
}

async function createReprogramaciones(prisma: PrismaClient): Promise<void> {
  for (const reprogramacion of localSnapshot.reprogramaciones) {
    const idCoordinador = await idUsuarioPorCorreo(
      prisma,
      reprogramacion.coordinadorCorreo,
    );
    const idRepartidor = await idUsuarioPorCorreo(
      prisma,
      reprogramacion.repartidorCorreo,
    );
    const datos = {
      idCoordinador,
      idRepartidor,
      idPedido: reprogramacion.idPedido,
      idParada: reprogramacion.idParada,
      fechaSolicitada: fecha(reprogramacion.fechaSolicitada),
      fechaResultado: fechaNullable(reprogramacion.fechaResultado),
      fechaReprogramada: fechaNullable(reprogramacion.fechaReprogramada),
      resultado: reprogramacion.resultado,
    };

    await prisma.reprogramar.upsert({
      where: { id: reprogramacion.id },
      update: datos,
      create: {
        id: reprogramacion.id,
        ...datos,
      },
    });
  }

  console.log(
    `[snapshot] reprogramaciones listas: ${localSnapshot.reprogramaciones.length}`,
  );
}

async function createGeocodingCache(prisma: PrismaClient): Promise<void> {
  for (const entrada of localSnapshot.geocodingCache) {
    const datos = {
      latitud: entrada.latitud,
      longitud: entrada.longitud,
      proveedor: entrada.proveedor,
      creadoEn: fecha(entrada.creadoEn),
    };

    await prisma.geocodingCache.upsert({
      where: { direccionNormalizada: entrada.direccionNormalizada },
      update: datos,
      create: {
        direccionNormalizada: entrada.direccionNormalizada,
        ...datos,
      },
    });
  }

  console.log(
    `[snapshot] caché de geocodificación listo: ${localSnapshot.geocodingCache.length}`,
  );
}

async function actualizarSecuencias(prisma: PrismaClient): Promise<void> {
  const tablas = [
    'Flota',
    'Usuario',
    'Zona',
    'CentroDeDistribucion',
    'Vehiculo',
    'Pedido',
    'Parada',
    'Ruta',
    'Reprogramar',
    'Reporte',
  ];

  for (const tabla of tablas) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(
        pg_get_serial_sequence('"${tabla}"', 'id'),
        GREATEST(COALESCE((SELECT MAX(id) FROM "${tabla}"), 1), 1),
        (SELECT COUNT(*) > 0 FROM "${tabla}")
      )`,
    );
  }
}

export async function createLocalSnapshot(prisma: PrismaClient): Promise<void> {
  await createZonas(prisma);
  await createCentros(prisma);
  await createVehiculos(prisma);
  await createRutas(prisma);
  await createParadas(prisma);
  await createPedidos(prisma);
  await createValidaciones(prisma);
  await createAsignaciones(prisma);
  await createRealizaciones(prisma);
  await createReprogramaciones(prisma);
  await createGeocodingCache(prisma);
  await actualizarSecuencias(prisma);

  console.log('[snapshot] seed local completado');
}
