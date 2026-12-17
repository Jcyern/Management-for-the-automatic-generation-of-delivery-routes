export type RolCoordinadorSeed = 'ADMINISTRADOR' | 'LOGISTICO' | 'SUPERVISOR' ;




export type UsuarioBaseSeed = {
  email: string;
  password: string;
  nombre: string;
  roluser: 'COORDINADOR'|'REPARTIDOR'
};


export type CoordinadorSeed = UsuarioBaseSeed & {
    roluser: "COORDINADOR"
    rol : RolCoordinadorSeed
}

export type RepartidorSeed = UsuarioBaseSeed & {
    roluser: "REPARTIDOR"
    edad: number
    flota: string
}

export type UsuarioSeed = CoordinadorSeed | RepartidorSeed

export type ZonaSeed = {
  id: number;
  nombre: string;
};

export type CentroSnapshotSeed = {
  id: number;
  nombre: string;
  programaLogistico: string;
  direccion: string | null;
  latitud: number | null;
  longitud: number | null;
  zonasIds: number[];
  crearRutasCorreos: string[];
  validarRutasCorreos: string[];
  repartidoresCorreos: string[];
};

export type VehiculoSnapshotSeed = {
  id: number;
  capacidad: number;
  flota: string;
};

export type RutaSnapshotSeed = {
  id: number;
  estado: 'Pendiente' | 'En_Curso' | 'Terminada';
  fechaRealizacion: string;
  proporcionPedidosTipoEntrega: number;
  cantidadTotalPedidos: number;
  logisticoCorreo: string;
  idVehiculo: number | null;
  idReporte: number | null;
  zonasIds: number[];
};

export type ParadaSnapshotSeed = {
  id: number;
  estadoEjecucion:
    | 'Pendiente'
    | 'Visitada'
    | 'Fallida'
    | 'Reprogramacion_Solicitada'
    | 'Reprogramada'
    | null;
  observacionEntrega: string | null;
  orden: number;
  distanciaDesdeAnteriorKm: number | null;
  tiempoEstimadoMin: number | null;
  rutasIds: number[];
};

export type PedidoSnapshotSeed = {
  id: number;
  idCentro: number;
  idZona: number;
  coordinadorCorreo: string;
  destinatario: string;
  direccion: string;
  fechaPrevista: string;
  fechaEntrega: string | null;
  idParada: number | null;
  idRuta: number | null;
  prioridad: 'Baja' | 'Media' | 'Urgente';
  tipoEntrega: 'Paqueteria' | 'Perecederos' | 'Documentos' | 'Sin_Clasificar';
  estado: 'Pendiente' | 'Entregado' | 'Fallido' | 'En_Ruta';
  latitud: number | null;
  longitud: number | null;
};

export type ValidacionSnapshotSeed = {
  idRuta: number;
  supervisorCorreo: string;
  fecha: string;
  observaciones: string | null;
  aprobadoRechazado: boolean;
};

export type AsignacionSnapshotSeed = {
  idRuta: number;
  coordinadorCorreo: string;
  repartidorCorreo: string;
  fecha: string;
};

export type RealizacionSnapshotSeed = {
  idRuta: number;
  repartidorCorreo: string;
  idVehiculo: number;
};

export type ReprogramacionSnapshotSeed = {
  id: number;
  coordinadorCorreo: string;
  repartidorCorreo: string;
  idPedido: number;
  idParada: number | null;
  fechaSolicitada: string;
  fechaResultado: string | null;
  fechaReprogramada: string | null;
  resultado: boolean | null;
};

export type GeocodingCacheSnapshotSeed = {
  direccionNormalizada: string;
  latitud: number;
  longitud: number;
  proveedor: string;
  creadoEn: string;
};

export type LocalSnapshotSeed = {
  zonas: ZonaSeed[];
  centros: CentroSnapshotSeed[];
  vehiculos: VehiculoSnapshotSeed[];
  rutas: RutaSnapshotSeed[];
  paradas: ParadaSnapshotSeed[];
  pedidos: PedidoSnapshotSeed[];
  validaciones: ValidacionSnapshotSeed[];
  asignaciones: AsignacionSnapshotSeed[];
  realizaciones: RealizacionSnapshotSeed[];
  reprogramaciones: ReprogramacionSnapshotSeed[];
  geocodingCache: GeocodingCacheSnapshotSeed[];
};
