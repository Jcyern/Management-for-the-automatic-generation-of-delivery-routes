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

export type CentroSeed = {
  nombre: string;
  programaLogistico: string;
  direccion: string;
  latitud: number;
  longitud: number;
  zonasIds: number[];
};

export type PedidoSeed = {
  destinatario: string;
  direccion: string;
  latitud: number;
  longitud: number;
  centro: string;
  idZona: number;
  prioridad: 'Baja' | 'Media' | 'Urgente';
  tipoEntrega: 'Paqueteria' | 'Perecederos' | 'Documentos';
  fechaPrevista: string;
};

export type RutaSeed = {
  clave: string;
  centro: string;
  pedidos: string[];
  fechaRealizacion: string;
  validacion?: {
    aprobadoRechazado: boolean;
    observaciones: string;
    fecha: string;
  };
};
