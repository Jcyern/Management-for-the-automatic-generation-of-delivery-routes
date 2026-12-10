import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MapaRuta } from './MapaRuta';
import type { RutaParada, RutaPedidoDetalle } from '../types/ruta';

vi.mock('leaflet', () => ({
  divIcon: vi.fn(() => ({})),
  latLngBounds: vi.fn(() => ({})),
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="mapa">{children}</div>
  ),
  TileLayer: () => null,
  Marker: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Polyline: ({ positions }: { positions: [number, number][] }) => (
    <div data-testid="linea" data-positions={JSON.stringify(positions)} />
  ),
  useMap: () => ({ setView: vi.fn(), fitBounds: vi.fn() }),
}));

function crearPedido(
  id: number,
  latitud: number,
  longitud: number,
): RutaPedidoDetalle {
  return {
    id,
    destinatario: `Destinatario ${id}`,
    direccion: `Dirección ${id}`,
    prioridad: 'Media',
    tipoEntrega: 'Paqueteria',
    estado: 'Pendiente',
    fechaPrevista: '2026-12-07T12:00:00.000Z',
    fechaEntrega: null,
    idZona: 1,
    idCentro: 10,
    idCoordinador: 1,
    latitud,
    longitud,
  };
}

const paradas: RutaParada[] = [
  {
    id: 1,
    orden: 1,
    estadoEjecucion: null,
    observacionEntrega: null,
    distanciaDesdeAnteriorKm: 1.2,
    tiempoEstimadoMin: 3,
    pedidoAsociados: [crearPedido(10, 23.15, -82.25)],
  },
];

const centro = { id: 10, nombre: 'Centro', latitud: 23.1, longitud: -82.3 };

describe('MapaRuta', () => {
  it('dibuja la geometría por calles cuando está disponible', () => {
    const geometria: [number, number][] = [
      [23.1, -82.3],
      [23.12, -82.28],
      [23.15, -82.25],
    ];

    render(<MapaRuta paradas={paradas} centro={centro} geometria={geometria} />);

    expect(screen.getByTestId('linea').dataset.positions).toBe(
      JSON.stringify(geometria),
    );
  });

  it('cae a los puntos ordenados cuando no hay geometría', () => {
    render(<MapaRuta paradas={paradas} centro={centro} geometria={null} />);

    expect(screen.getByTestId('linea').dataset.positions).toBe(
      JSON.stringify([
        [23.1, -82.3],
        [23.15, -82.25],
      ]),
    );
  });

  it('muestra el orden de las paradas en los marcadores', () => {
    render(<MapaRuta paradas={paradas} centro={centro} />);

    expect(screen.getByText('Parada 1')).toBeInTheDocument();
    expect(screen.getByText('Centro de distribución')).toBeInTheDocument();
  });
});
