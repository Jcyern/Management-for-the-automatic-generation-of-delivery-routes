import { describe, expect, it } from 'vitest';
import {
  PREFIJO_SOLICITUD_CAMBIO_RUTA,
  aplicarSolicitudCambioAValores,
  describirCriteriosSolicitados,
  parsearSolicitudCambio,
} from './solicitudCambio';

describe('parsearSolicitudCambio', () => {
  it('decodifica una solicitud estructurada de ajuste', () => {
    const observaciones = `${PREFIJO_SOLICITUD_CAMBIO_RUTA}${JSON.stringify({
      cambiarProporcion: true,
      cambiarCantidad: false,
      cambiarZonas: true,
      proporcionSugerida: 80,
      cantidadSugerida: null,
      zonasSugeridasIds: [2, 3],
      observaciones: 'Equilibrar zonas',
    })}`;

    expect(parsearSolicitudCambio(observaciones)).toEqual({
      cambiarProporcion: true,
      cambiarCantidad: false,
      cambiarZonas: true,
      proporcionSugerida: 80,
      cantidadSugerida: null,
      zonasSugeridasIds: [2, 3],
      observaciones: 'Equilibrar zonas',
    });
  });

  it('devuelve null para observaciones libres de un rechazo', () => {
    expect(parsearSolicitudCambio('El vehículo no es adecuado')).toBeNull();
    expect(parsearSolicitudCambio(null)).toBeNull();
    expect(parsearSolicitudCambio(undefined)).toBeNull();
  });

  it('devuelve null si el contenido estructurado está corrupto', () => {
    expect(
      parsearSolicitudCambio(`${PREFIJO_SOLICITUD_CAMBIO_RUTA}{roto`),
    ).toBeNull();
  });
});

describe('describirCriteriosSolicitados', () => {
  it('describe cada criterio con los valores sugeridos', () => {
    const criterios = describirCriteriosSolicitados(
      {
        cambiarProporcion: true,
        cambiarCantidad: true,
        cambiarZonas: true,
        proporcionSugerida: 75,
        cantidadSugerida: 12,
        zonasSugeridasIds: [2, 3],
        observaciones: null,
      },
      [
        { id: 2, nombre: 'Centro' },
        { id: 3, nombre: 'Norte' },
      ],
    );

    expect(criterios).toEqual([
      'Proporción clasificada: 75%',
      'Cantidad total de pedidos: 12',
      'Zonas cubiertas: Centro, Norte',
    ]);
  });

  it('usa etiquetas genéricas cuando no hay valores sugeridos', () => {
    const criterios = describirCriteriosSolicitados({
      cambiarProporcion: true,
      cambiarCantidad: true,
      cambiarZonas: true,
      proporcionSugerida: null,
      cantidadSugerida: null,
      zonasSugeridasIds: [],
      observaciones: null,
    });

    expect(criterios).toEqual([
      'Proporción de pedidos clasificados',
      'Cantidad total de pedidos',
      'Zonas cubiertas',
    ]);
  });
});

describe('aplicarSolicitudCambioAValores', () => {
  const actuales = {
    proporcion: '50',
    cantidad: '10',
    zonasIds: [1],
  };

  it('aplica solo los criterios solicitados', () => {
    expect(
      aplicarSolicitudCambioAValores(
        {
          cambiarProporcion: true,
          cambiarCantidad: false,
          cambiarZonas: false,
          proporcionSugerida: 80,
          cantidadSugerida: null,
          zonasSugeridasIds: [],
          observaciones: null,
        },
        actuales,
      ),
    ).toEqual({
      proporcion: '80',
      cantidad: '10',
      zonasIds: [1],
    });
  });

  it('permite dejar la ruta sin zonas cuando se solicita cambiar zonas', () => {
    expect(
      aplicarSolicitudCambioAValores(
        {
          cambiarProporcion: false,
          cambiarCantidad: false,
          cambiarZonas: true,
          proporcionSugerida: null,
          cantidadSugerida: null,
          zonasSugeridasIds: [],
          observaciones: null,
        },
        actuales,
      ),
    ).toEqual({
      proporcion: '50',
      cantidad: '10',
      zonasIds: [],
    });
  });

  it('elimina ids duplicados de las zonas sugeridas', () => {
    expect(
      aplicarSolicitudCambioAValores(
        {
          cambiarProporcion: false,
          cambiarCantidad: false,
          cambiarZonas: true,
          proporcionSugerida: null,
          cantidadSugerida: null,
          zonasSugeridasIds: [2, 2, 3],
          observaciones: null,
        },
        actuales,
      ),
    ).toEqual({
      proporcion: '50',
      cantidad: '10',
      zonasIds: [2, 3],
    });
  });
});
