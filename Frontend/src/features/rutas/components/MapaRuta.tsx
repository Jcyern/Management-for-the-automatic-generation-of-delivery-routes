import { useEffect, useMemo } from 'react';
import * as L from 'leaflet';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import type { RutaCentroResumen, RutaParada } from '../types/ruta';
import { construirPuntosRuta } from '../utils/mapaRuta';
import 'leaflet/dist/leaflet.css';
import './MapaRuta.css';

interface MapaRutaProps {
  /** Route stops already ordered by the backend. */
  paradas: RutaParada[];

  /** Distribution center used as the route origin, when it has coordinates. */
  centro?: RutaCentroResumen | null;

  /**
   * Road-following geometry in `[latitud, longitud]` pairs.
   *
   * When present it is drawn instead of straight lines between stops. If the
   * backend could not resolve it, the map falls back to the ordered points.
   */
  geometria?: [number, number][] | null;
}

const ICONO_CENTRO = L.divIcon({
  className: 'mapa-ruta-icon mapa-ruta-icon--centro',
  html: '<span>C</span>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  popupAnchor: [0, -17],
});

function crearIconoParada(orden: number): L.DivIcon {
  return L.divIcon({
    className: 'mapa-ruta-icon mapa-ruta-icon--parada',
    html: `<span>${orden}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
}

/**
 * Fits the map viewport to every point of the route.
 */
function AjustarVista({ posiciones }: { posiciones: [number, number][] }) {
  const map = useMap();

  useEffect(() => {
    if (posiciones.length === 0) return;
    if (posiciones.length === 1) {
      map.setView(posiciones[0], 14);
      return;
    }
    map.fitBounds(L.latLngBounds(posiciones), { padding: [40, 40] });
  }, [map, posiciones]);

  return null;
}

/**
 * Draws the ordered stops of a route on an OpenStreetMap street map.
 *
 * The distribution center is shown as the origin and each stop is a numbered
 * marker following `parada.orden`. A polyline connects the points in the same
 * execution order.
 */
export function MapaRuta({ paradas, centro, geometria }: MapaRutaProps) {
  const puntos = useMemo(
    () => construirPuntosRuta(paradas, centro),
    [paradas, centro],
  );
  const posiciones = useMemo(
    () => puntos.map((punto) => [punto.lat, punto.lng] as [number, number]),
    [puntos],
  );
  const linea = useMemo(
    () =>
      geometria !== null && geometria !== undefined && geometria.length >= 2
        ? geometria
        : posiciones,
    [geometria, posiciones],
  );

  if (puntos.length === 0) {
    return (
      <p className="mapa-ruta-vacio">
        Esta ruta no tiene coordenadas disponibles para mostrar el recorrido.
      </p>
    );
  }

  return (
    <MapContainer
      center={posiciones[0]}
      zoom={12}
      scrollWheelZoom
      className="mapa-ruta"
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <AjustarVista posiciones={linea} />

      <Polyline
        positions={linea}
        pathOptions={{ color: '#2563eb', weight: 4, opacity: 0.75 }}
      />

      {puntos.map((punto) => (
        <Marker
          key={punto.key}
          position={[punto.lat, punto.lng]}
          icon={punto.esCentro ? ICONO_CENTRO : crearIconoParada(punto.orden)}
        >
          <Popup>
            <div className="mapa-ruta-popup">
              <strong>
                {punto.esCentro
                  ? 'Centro de distribución'
                  : `Parada ${punto.orden}`}
              </strong>

              {punto.esCentro ? (
                <p>Punto de partida de la ruta.</p>
              ) : (
                <ul>
                  {punto.pedidos.map((pedido) => (
                    <li key={pedido.id}>
                      <span className="mapa-ruta-pedido-id">
                        #PED-{pedido.id}
                      </span>
                      <span>{pedido.destinatario}</span>
                      <span>{pedido.direccion}</span>
                      <span
                        className={`badge badge--pedido-${pedido.estado
                          .toLowerCase()
                          .replace(/\s+/g, '_')}`}
                      >
                        {pedido.estado.replace('_', ' ')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {!punto.esCentro &&
                (punto.distanciaKm != null || punto.tiempoMin != null) && (
                  <p className="mapa-ruta-metricas">
                    {punto.distanciaKm != null
                      ? `${punto.distanciaKm.toFixed(1)} km`
                      : ''}
                    {punto.distanciaKm != null && punto.tiempoMin != null
                      ? ' · '
                      : ''}
                    {punto.tiempoMin != null ? `${punto.tiempoMin} min` : ''}
                  </p>
                )}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
