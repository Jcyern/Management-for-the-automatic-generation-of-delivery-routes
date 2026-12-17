import type { LocalSnapshotSeed } from '../tipos.js';

/**
 * Instantánea de los datos de la base de datos local.
 * Los usuarios de prueba se crean desde datos.ts.
 */
export const localSnapshot: LocalSnapshotSeed = {
  "zonas": [
    {
      "id": 1,
      "nombre": "Habana Vieja"
    },
    {
      "id": 2,
      "nombre": "Vedado"
    },
    {
      "id": 3,
      "nombre": "Centro Habana"
    },
    {
      "id": 4,
      "nombre": "Marianao"
    },
    {
      "id": 5,
      "nombre": "Diez de Octubre"
    },
    {
      "id": 6,
      "nombre": "Playa"
    }
  ],
  "centros": [
    {
      "id": 2,
      "nombre": "Centro De Distribución Playa",
      "programaLogistico": "Programa Actual",
      "direccion": "Café Fortuna Joe, 2402, 1ra Avenida, Miramar, Playa, La Habana, 11309, Cuba",
      "latitud": 23.1246755,
      "longitud": -82.4254971,
      "zonasIds": [
        2
      ],
      "crearRutasCorreos": [
        "logic@deliveryroutes.com"
      ],
      "validarRutasCorreos": [
        "admin@deliveryroutes.com"
      ],
      "repartidoresCorreos": [
        "repartidor@deliveryroutes.com"
      ]
    },
    {
      "id": 5,
      "nombre": "Centro De Distribución de Malecón",
      "programaLogistico": "Programa Actuañ",
      "direccion": "Calle 5ta, Vedado – Malecón, Plaza de la Revolución, La Habana, 33100, Cuba",
      "latitud": 23.1396586,
      "longitud": -82.4000382,
      "zonasIds": [
        6
      ],
      "crearRutasCorreos": [
        "admin@deliveryroutes.com"
      ],
      "validarRutasCorreos": [],
      "repartidoresCorreos": []
    },
    {
      "id": 6,
      "nombre": "Centro Habana",
      "programaLogistico": "PL-HABANA-VIEJA",
      "direccion": "Calle Amargura #60, Habana Vieja, La Habana",
      "latitud": 23.137,
      "longitud": -82.359,
      "zonasIds": [
        1,
        3,
        5
      ],
      "crearRutasCorreos": [
        "logic@deliveryroutes.com"
      ],
      "validarRutasCorreos": [
        "superv@deliveryroutes.com"
      ],
      "repartidoresCorreos": [
        "repartidor@deliveryroutes.com"
      ]
    },
    {
      "id": 7,
      "nombre": "Centro Plaza",
      "programaLogistico": "PL-PLAZA",
      "direccion": "Avenida 26 y Calle 5, Nuevo Vedado, Plaza de la Revolución, La Habana",
      "latitud": 23.1235,
      "longitud": -82.389,
      "zonasIds": [
        2,
        4,
        6
      ],
      "crearRutasCorreos": [
        "logic@deliveryroutes.com"
      ],
      "validarRutasCorreos": [
        "superv@deliveryroutes.com"
      ],
      "repartidoresCorreos": []
    }
  ],
  "vehiculos": [
    {
      "id": 1,
      "capacidad": 10,
      "flota": "Cerro"
    },
    {
      "id": 2,
      "capacidad": 10,
      "flota": "Habana Del Este"
    },
    {
      "id": 3,
      "capacidad": 15,
      "flota": "Cerro"
    },
    {
      "id": 4,
      "capacidad": 8,
      "flota": "Lisa"
    }
  ],
  "rutas": [
    {
      "id": 14,
      "estado": "Terminada",
      "fechaRealizacion": "2026-12-10T18:16:54.131Z",
      "proporcionPedidosTipoEntrega": 100,
      "cantidadTotalPedidos": 5,
      "logisticoCorreo": "logic@deliveryroutes.com",
      "idVehiculo": 2,
      "idReporte": null,
      "zonasIds": [
        1,
        3,
        5
      ]
    },
    {
      "id": 17,
      "estado": "Terminada",
      "fechaRealizacion": "2026-12-10T19:22:43.017Z",
      "proporcionPedidosTipoEntrega": 100,
      "cantidadTotalPedidos": 4,
      "logisticoCorreo": "logic@deliveryroutes.com",
      "idVehiculo": 2,
      "idReporte": null,
      "zonasIds": [
        3,
        5
      ]
    }
  ],
  "paradas": [
    {
      "id": 43,
      "estadoEjecucion": "Visitada",
      "observacionEntrega": "Perfect",
      "orden": 1,
      "distanciaDesdeAnteriorKm": 0.261,
      "tiempoEstimadoMin": 1,
      "rutasIds": [
        14
      ]
    },
    {
      "id": 44,
      "estadoEjecucion": "Visitada",
      "observacionEntrega": null,
      "orden": 2,
      "distanciaDesdeAnteriorKm": 0.22,
      "tiempoEstimadoMin": 1,
      "rutasIds": [
        14
      ]
    },
    {
      "id": 45,
      "estadoEjecucion": "Fallida",
      "observacionEntrega": "No estaba en casa",
      "orden": 3,
      "distanciaDesdeAnteriorKm": 0.297,
      "tiempoEstimadoMin": 1,
      "rutasIds": [
        14
      ]
    },
    {
      "id": 46,
      "estadoEjecucion": "Visitada",
      "observacionEntrega": null,
      "orden": 4,
      "distanciaDesdeAnteriorKm": 2.391,
      "tiempoEstimadoMin": 4,
      "rutasIds": [
        14
      ]
    },
    {
      "id": 47,
      "estadoEjecucion": "Visitada",
      "observacionEntrega": null,
      "orden": 5,
      "distanciaDesdeAnteriorKm": 3.136,
      "tiempoEstimadoMin": 5,
      "rutasIds": [
        14
      ]
    },
    {
      "id": 62,
      "estadoEjecucion": "Reprogramacion_Solicitada",
      "observacionEntrega": null,
      "orden": 1,
      "distanciaDesdeAnteriorKm": 0.439,
      "tiempoEstimadoMin": 1,
      "rutasIds": [
        17
      ]
    },
    {
      "id": 63,
      "estadoEjecucion": "Visitada",
      "observacionEntrega": null,
      "orden": 2,
      "distanciaDesdeAnteriorKm": 1.112,
      "tiempoEstimadoMin": 2,
      "rutasIds": [
        17
      ]
    },
    {
      "id": 64,
      "estadoEjecucion": "Reprogramacion_Solicitada",
      "observacionEntrega": null,
      "orden": 3,
      "distanciaDesdeAnteriorKm": 2.657,
      "tiempoEstimadoMin": 4,
      "rutasIds": [
        17
      ]
    },
    {
      "id": 65,
      "estadoEjecucion": "Visitada",
      "observacionEntrega": null,
      "orden": 4,
      "distanciaDesdeAnteriorKm": 1.175,
      "tiempoEstimadoMin": 2,
      "rutasIds": [
        17
      ]
    }
  ],
  "pedidos": [
    {
      "id": 7,
      "idCentro": 6,
      "idZona": 1,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Marta Ruiz",
      "direccion": "Hotel Ambos Mundos, Calle Obispo #153, Habana Vieja",
      "fechaPrevista": "2026-12-05T14:00:00.000Z",
      "fechaEntrega": "2026-12-10T17:20:26.402Z",
      "idParada": 43,
      "idRuta": 14,
      "prioridad": "Media",
      "tipoEntrega": "Paqueteria",
      "estado": "Entregado",
      "latitud": 23.1376,
      "longitud": -82.3584
    },
    {
      "id": 8,
      "idCentro": 6,
      "idZona": 1,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Jorge Méndez",
      "direccion": "Catedral de La Habana, Calle Empedrado #156, Habana Vieja",
      "fechaPrevista": "2026-12-05T14:30:00.000Z",
      "fechaEntrega": "2026-12-10T17:20:31.808Z",
      "idParada": 44,
      "idRuta": 14,
      "prioridad": "Urgente",
      "tipoEntrega": "Documentos",
      "estado": "Entregado",
      "latitud": 23.1364,
      "longitud": -82.3594
    },
    {
      "id": 9,
      "idCentro": 6,
      "idZona": 1,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Yamilé Torres",
      "direccion": "Plaza Vieja, Calle San Ignacio #10, Habana Vieja",
      "fechaPrevista": "2026-12-05T15:00:00.000Z",
      "fechaEntrega": "2026-12-10T17:20:44.293Z",
      "idParada": 45,
      "idRuta": 14,
      "prioridad": "Baja",
      "tipoEntrega": "Perecederos",
      "estado": "Fallido",
      "latitud": 23.1354,
      "longitud": -82.3578
    },
    {
      "id": 10,
      "idCentro": 6,
      "idZona": 3,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Carlos Valdés",
      "direccion": "Hotel Saratoga, Paseo de Martí #603, Centro Habana",
      "fechaPrevista": "2026-12-05T15:30:00.000Z",
      "fechaEntrega": null,
      "idParada": 62,
      "idRuta": 17,
      "prioridad": "Urgente",
      "tipoEntrega": "Paqueteria",
      "estado": "En_Ruta",
      "latitud": 23.136,
      "longitud": -82.3618
    },
    {
      "id": 11,
      "idCentro": 6,
      "idZona": 3,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Dalia Fernández",
      "direccion": "Calle San Rafael #1010, Centro Habana",
      "fechaPrevista": "2026-12-05T16:00:00.000Z",
      "fechaEntrega": "2026-12-10T17:20:46.350Z",
      "idParada": 46,
      "idRuta": 14,
      "prioridad": "Media",
      "tipoEntrega": "Documentos",
      "estado": "Entregado",
      "latitud": 23.136,
      "longitud": -82.375
    },
    {
      "id": 12,
      "idCentro": 6,
      "idZona": 3,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "René Castillo",
      "direccion": "Calle Neptuno #306, Centro Habana",
      "fechaPrevista": "2026-12-05T16:30:00.000Z",
      "fechaEntrega": "2026-12-10T18:26:01.442Z",
      "idParada": 63,
      "idRuta": 17,
      "prioridad": "Baja",
      "tipoEntrega": "Paqueteria",
      "estado": "Entregado",
      "latitud": 23.137,
      "longitud": -82.371
    },
    {
      "id": 13,
      "idCentro": 6,
      "idZona": 5,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Mayra Linares",
      "direccion": "Calle Luyanó #115, Diez de Octubre",
      "fechaPrevista": "2026-12-05T17:00:00.000Z",
      "fechaEntrega": null,
      "idParada": 64,
      "idRuta": 17,
      "prioridad": "Media",
      "tipoEntrega": "Perecederos",
      "estado": "En_Ruta",
      "latitud": 23.116,
      "longitud": -82.366
    },
    {
      "id": 14,
      "idCentro": 6,
      "idZona": 5,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Osvaldo Pérez",
      "direccion": "Mercado Agropecuario de Luyanó, Calle Luyanó, Diez de Octubre",
      "fechaPrevista": "2026-12-05T17:30:00.000Z",
      "fechaEntrega": "2026-12-10T17:20:49.302Z",
      "idParada": 47,
      "idRuta": 14,
      "prioridad": "Urgente",
      "tipoEntrega": "Paqueteria",
      "estado": "Entregado",
      "latitud": 23.114,
      "longitud": -82.368
    },
    {
      "id": 15,
      "idCentro": 6,
      "idZona": 5,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Lisandra Cruz",
      "direccion": "Calle Santa Catalina #710, Diez de Octubre",
      "fechaPrevista": "2026-12-05T18:00:00.000Z",
      "fechaEntrega": "2026-12-10T18:26:12.310Z",
      "idParada": 65,
      "idRuta": 17,
      "prioridad": "Baja",
      "tipoEntrega": "Documentos",
      "estado": "Entregado",
      "latitud": 23.11,
      "longitud": -82.37
    },
    {
      "id": 16,
      "idCentro": 7,
      "idZona": 2,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Ernesto Gómez",
      "direccion": "Hotel Nacional de Cuba, Calle 21 y O, Vedado",
      "fechaPrevista": "2026-12-06T14:00:00.000Z",
      "fechaEntrega": null,
      "idParada": null,
      "idRuta": null,
      "prioridad": "Media",
      "tipoEntrega": "Perecederos",
      "estado": "Pendiente",
      "latitud": 23.1422,
      "longitud": -82.3845
    },
    {
      "id": 17,
      "idCentro": 7,
      "idZona": 2,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Claudia Herrera",
      "direccion": "Coppelia, Calle 23 y L, Vedado",
      "fechaPrevista": "2026-12-06T14:30:00.000Z",
      "fechaEntrega": null,
      "idParada": null,
      "idRuta": null,
      "prioridad": "Baja",
      "tipoEntrega": "Paqueteria",
      "estado": "Pendiente",
      "latitud": 23.1399,
      "longitud": -82.3825
    },
    {
      "id": 18,
      "idCentro": 7,
      "idZona": 2,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Rafael Núñez",
      "direccion": "Universidad de La Habana, Calle L y San Lázaro, Vedado",
      "fechaPrevista": "2026-12-20T09:00:00.000Z",
      "fechaEntrega": null,
      "idParada": null,
      "idRuta": null,
      "prioridad": "Urgente",
      "tipoEntrega": "Documentos",
      "estado": "Pendiente",
      "latitud": 23.137,
      "longitud": -82.381
    },
    {
      "id": 19,
      "idCentro": 7,
      "idZona": 4,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Teresa Molina",
      "direccion": "Avenida 51 #11808, Marianao",
      "fechaPrevista": "2026-12-06T15:30:00.000Z",
      "fechaEntrega": null,
      "idParada": null,
      "idRuta": null,
      "prioridad": "Media",
      "tipoEntrega": "Paqueteria",
      "estado": "Pendiente",
      "latitud": 23.086,
      "longitud": -82.417
    },
    {
      "id": 20,
      "idCentro": 7,
      "idZona": 4,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Iván Rodríguez",
      "direccion": "Calle 31 #3602, Marianao",
      "fechaPrevista": "2026-12-06T16:00:00.000Z",
      "fechaEntrega": null,
      "idParada": null,
      "idRuta": null,
      "prioridad": "Baja",
      "tipoEntrega": "Perecederos",
      "estado": "Pendiente",
      "latitud": 23.089,
      "longitud": -82.413
    },
    {
      "id": 21,
      "idCentro": 7,
      "idZona": 6,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Sonia Delgado",
      "direccion": "Calle 42 #3105, Playa",
      "fechaPrevista": "2026-12-06T16:30:00.000Z",
      "fechaEntrega": null,
      "idParada": null,
      "idRuta": null,
      "prioridad": "Baja",
      "tipoEntrega": "Paqueteria",
      "estado": "Pendiente",
      "latitud": 23.119,
      "longitud": -82.428
    },
    {
      "id": 22,
      "idCentro": 7,
      "idZona": 6,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Miguel Ángel Suárez",
      "direccion": "Avenida 5ta #8201, Playa",
      "fechaPrevista": "2026-12-06T17:00:00.000Z",
      "fechaEntrega": null,
      "idParada": null,
      "idRuta": null,
      "prioridad": "Media",
      "tipoEntrega": "Documentos",
      "estado": "Pendiente",
      "latitud": 23.128,
      "longitud": -82.421
    },
    {
      "id": 23,
      "idCentro": 2,
      "idZona": 2,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "destinatario": "Martha",
      "direccion": "Malecón View, 625, Malecón, Vedado – Malecón, Plaza de la Revolución, La Habana, Diez de Octubre, 33100, Cuba",
      "fechaPrevista": "2026-12-10T18:43:58.517Z",
      "fechaEntrega": null,
      "idParada": null,
      "idRuta": null,
      "prioridad": "Media",
      "tipoEntrega": "Perecederos",
      "estado": "Pendiente",
      "latitud": 23.1424289,
      "longitud": -82.4002925
    }
  ],
  "validaciones": [
    {
      "idRuta": 14,
      "supervisorCorreo": "superv@deliveryroutes.com",
      "fecha": "2026-12-10T17:19:37.092Z",
      "observaciones": null,
      "aprobadoRechazado": true
    },
    {
      "idRuta": 17,
      "supervisorCorreo": "superv@deliveryroutes.com",
      "fecha": "2026-12-10T18:25:00.670Z",
      "observaciones": null,
      "aprobadoRechazado": true
    }
  ],
  "asignaciones": [
    {
      "idRuta": 14,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "repartidorCorreo": "repartidor@deliveryroutes.com",
      "fecha": "2026-12-10T18:19:00.000Z"
    },
    {
      "idRuta": 17,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "repartidorCorreo": "repartidor@deliveryroutes.com",
      "fecha": "2026-12-10T19:23:00.000Z"
    }
  ],
  "realizaciones": [
    {
      "idRuta": 14,
      "repartidorCorreo": "repartidor@deliveryroutes.com",
      "idVehiculo": 2
    },
    {
      "idRuta": 17,
      "repartidorCorreo": "repartidor@deliveryroutes.com",
      "idVehiculo": 2
    }
  ],
  "reprogramaciones": [
    {
      "id": 1,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "repartidorCorreo": "repartidor@deliveryroutes.com",
      "idPedido": 18,
      "idParada": null,
      "fechaSolicitada": "2026-12-10T18:13:41.739Z",
      "fechaResultado": "2026-12-10T18:13:47.058Z",
      "fechaReprogramada": "2026-12-20T09:00:00.000Z",
      "resultado": true
    },
    {
      "id": 2,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "repartidorCorreo": "repartidor@deliveryroutes.com",
      "idPedido": 17,
      "idParada": null,
      "fechaSolicitada": "2026-12-10T18:13:51.072Z",
      "fechaResultado": "2026-12-10T18:13:51.101Z",
      "fechaReprogramada": null,
      "resultado": false
    },
    {
      "id": 3,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "repartidorCorreo": "repartidor@deliveryroutes.com",
      "idPedido": 10,
      "idParada": 62,
      "fechaSolicitada": "2026-12-10T18:25:54.026Z",
      "fechaResultado": null,
      "fechaReprogramada": null,
      "resultado": null
    },
    {
      "id": 4,
      "coordinadorCorreo": "logic@deliveryroutes.com",
      "repartidorCorreo": "repartidor@deliveryroutes.com",
      "idPedido": 13,
      "idParada": 64,
      "fechaSolicitada": "2026-12-10T18:26:07.026Z",
      "fechaResultado": null,
      "fechaReprogramada": null,
      "resultado": null
    }
  ],
  "geocodingCache": [
    {
      "direccionNormalizada": "cafe fortuna joe 2402 1ra avenida miramar playa la habana 11309 cuba",
      "latitud": 23.1246755,
      "longitud": -82.4254971,
      "proveedor": "nominatim",
      "creadoEn": "2026-11-27T20:06:00.622Z"
    },
    {
      "direccionNormalizada": "calle 5ta vedado – malecon plaza de la revolucion la habana 33100 cuba",
      "latitud": 23.1396586,
      "longitud": -82.4000382,
      "proveedor": "nominatim",
      "creadoEn": "2026-11-27T20:13:32.413Z"
    },
    {
      "direccionNormalizada": "calle 12",
      "latitud": 19.5198799,
      "longitud": -99.1595693,
      "proveedor": "nominatim",
      "creadoEn": "2026-12-09T18:01:42.183Z"
    },
    {
      "direccionNormalizada": "malecon view 625 malecon vedado – malecon plaza de la revolucion la habana diez de octubre 33100 cuba",
      "latitud": 23.1424289,
      "longitud": -82.4002925,
      "proveedor": "nominatim",
      "creadoEn": "2026-12-09T18:44:05.723Z"
    },
    {
      "direccionNormalizada": "calle prueba 123",
      "latitud": -27.7204091,
      "longitud": -64.2166627,
      "proveedor": "nominatim",
      "creadoEn": "2026-12-12T02:42:10.129Z"
    }
  ]
};
