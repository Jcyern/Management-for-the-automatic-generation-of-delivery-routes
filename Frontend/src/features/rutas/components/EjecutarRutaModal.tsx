import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  MapPin,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { ApiError } from '../../../lib/apiClient';
import { reprogramacionesService } from '../../reprogramaciones/services/reprogramacionesService';
import { rutasService } from '../services/rutasService';
import type {
  EstadoEntrega,
  EstadoParada,
  Ruta,
  RutaParada,
} from '../types/ruta';
import './EjecutarRutaModal.css';

interface EjecutarRutaModalProps {
  /** Route currently being executed or already finished. */
  ruta: Ruta;

  /** Callback fired whenever the backend returns an updated route. */
  onUpdated: (ruta: Ruta) => void;

  /** Callback fired when the modal closes. */
  onClose: () => void;
}

const ESTADO_PARADA_LABEL: Record<EstadoParada, string> = {
  Pendiente: 'Pendiente',
  Visitada: 'Entregada',
  Fallida: 'Fallida',
  Reprogramacion_Solicitada: 'Reprogramación solicitada',
  Reprogramada: 'Reprogramada',
};

/**
 * Formats an ISO date for the order summary inside a stop.
 *
 * @param valor ISO date string.
 * @returns Localized date and time.
 */
function formatearFecha(valor: string): string {
  return new Date(valor).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Returns whether a stop already has a final result.
 *
 * @param estado Current stop state.
 * @returns True when the stop no longer accepts another result.
 */
function paradaCerrada(estado: EstadoParada | null): boolean {
  return estado !== null && estado !== 'Pendiente';
}

/**
 * Modal that lets the assigned driver close every stop and finish the route.
 *
 * Deliveries are registered stop by stop. A stop can also be sent to the
 * logistics coordinator for rescheduling; the coordinator decides later and
 * sets the new estimated date. The finish action remains disabled until every
 * stop has a final result, including pending reschedule requests.
 *
 * The route is reloaded when the modal opens so the driver sees the current
 * stop states (for example, stops already reprogrammed by the coordinator)
 * without reloading the whole page.
 */
export function EjecutarRutaModal({
  ruta,
  onUpdated,
  onClose,
}: EjecutarRutaModalProps) {
  const [rutaActual, setRutaActual] = useState(ruta);
  const [observaciones, setObservaciones] = useState<Record<number, string>>(
    {},
  );
  const [processingStop, setProcessingStop] = useState<number | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onUpdatedRef = useRef(onUpdated);
  /** True once the driver changes the route locally; skips stale reloads. */
  const accionLocal = useRef(false);

  useEffect(() => {
    onUpdatedRef.current = onUpdated;
  }, [onUpdated]);

  useEffect(() => {
    let cancelled = false;

    async function recargarRuta() {
      try {
        const fresca = await rutasService.getById(ruta.id);
        if (cancelled || accionLocal.current) return;
        setRutaActual(fresca);
        onUpdatedRef.current(fresca);
      } catch {
        // Si la recarga falla se mantiene la copia recibida por props.
      }
    }

    void recargarRuta();

    return () => {
      cancelled = true;
    };
  }, [ruta.id]);

  const paradas = rutaActual.paradas ?? [];
  const cerradas = paradas.filter((parada) =>
    paradaCerrada(parada.estadoEjecucion),
  );
  const entregadas = paradas.filter(
    (parada) => parada.estadoEjecucion === 'Visitada',
  );
  const fallidas = paradas.filter(
    (parada) => parada.estadoEjecucion === 'Fallida',
  );
  const reprogramadas = paradas.filter(
    (parada) =>
      parada.estadoEjecucion === 'Reprogramacion_Solicitada' ||
      parada.estadoEjecucion === 'Reprogramada',
  );
  const todasCerradas =
    paradas.length > 0 && cerradas.length === paradas.length;
  const puedeTerminar =
    rutaActual.estado === 'En_Curso' && todasCerradas && !isFinishing;

  const registrar = async (
    parada: RutaParada,
    estado: EstadoEntrega,
  ) => {
    if (processingStop !== null) return;

    accionLocal.current = true;
    setProcessingStop(parada.id);
    setError(null);
    try {
      const actualizada = await rutasService.registrarEntrega(
        rutaActual.id,
        parada.id,
        {
          estado,
          fechaEntrega: new Date().toISOString(),
          ...(observaciones[parada.id]
            ? { observacion: observaciones[parada.id] }
            : {}),
        },
      );
      setRutaActual(actualizada);
      onUpdated(actualizada);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'No se pudo registrar la entrega.',
      );
    } finally {
      setProcessingStop(null);
    }
  };

  const solicitarReprogramacion = async (parada: RutaParada) => {
    if (processingStop !== null) return;

    accionLocal.current = true;
    setProcessingStop(parada.id);
    setError(null);
    try {
      await reprogramacionesService.create({ idParada: parada.id });
      const actualizada: Ruta = {
        ...rutaActual,
        paradas: paradas.map((actual) =>
          actual.id === parada.id
            ? { ...actual, estadoEjecucion: 'Reprogramacion_Solicitada' }
            : actual,
        ),
      };
      setRutaActual(actualizada);
      onUpdated(actualizada);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'No se pudo solicitar la reprogramación.',
      );
    } finally {
      setProcessingStop(null);
    }
  };

  const terminar = async () => {
    if (!puedeTerminar) return;

    accionLocal.current = true;
    setIsFinishing(true);
    setError(null);
    try {
      const resumen = await rutasService.terminarRuta(rutaActual.id);
      const actualizada = {
        ...rutaActual,
        ...resumen,
        paradas: rutaActual.paradas,
      };
      setRutaActual(actualizada);
      onUpdated(actualizada);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'No se pudo terminar la ruta.',
      );
    } finally {
      setIsFinishing(false);
    }
  };

  return (
    <div className="ejecutar-ruta">
      <header className="ejecutar-ruta-resumen">
        <div>
          <span className="ejecutar-ruta-label">Estado</span>
          <strong>{rutaActual.estado.replace('_', ' ')}</strong>
        </div>
        <div>
          <span className="ejecutar-ruta-label">Paradas</span>
          <strong>{paradas.length}</strong>
        </div>
        <div>
          <span className="ejecutar-ruta-label">Entregadas</span>
          <strong>{entregadas.length}</strong>
        </div>
        <div>
          <span className="ejecutar-ruta-label">Fallidas</span>
          <strong>{fallidas.length}</strong>
        </div>
        <div>
          <span className="ejecutar-ruta-label">Reprogramadas</span>
          <strong>{reprogramadas.length}</strong>
        </div>
      </header>

      {error && <div className="alert-error">{error}</div>}

      {paradas.length === 0 ? (
        <p className="ejecutar-ruta-vacia">
          Esta ruta no tiene paradas registradas.
        </p>
      ) : (
        <ol className="ejecutar-ruta-paradas">
          {paradas.map((parada) => {
            const cerrada = paradaCerrada(parada.estadoEjecucion);
            const estado = parada.estadoEjecucion ?? 'Pendiente';

            return (
              <li key={parada.id} className="ejecutar-ruta-parada">
                <div className="ejecutar-ruta-parada-head">
                  <span className="ejecutar-ruta-orden">
                    <MapPin size={15} /> Parada {parada.orden}
                  </span>
                  <span
                    className={`badge badge--parada-${estado.toLowerCase()}`}
                  >
                    {ESTADO_PARADA_LABEL[estado]}
                  </span>
                </div>

                <div className="ejecutar-ruta-pedidos">
                  {parada.pedidoAsociados.map((pedido) => (
                    <article key={pedido.id} className="ejecutar-ruta-pedido">
                      <div>
                        <strong>{pedido.destinatario}</strong>
                        <span>{pedido.direccion}</span>
                        <span className="ejecutar-ruta-pedido-fecha">
                          Prevista: {formatearFecha(pedido.fechaPrevista)}
                        </span>
                      </div>
                      <span
                        className={`badge badge--pedido-${pedido.estado.toLowerCase()}`}
                      >
                        {pedido.estado.replace('_', ' ')}
                      </span>
                    </article>
                  ))}
                </div>

                {parada.observacionEntrega && (
                  <p className="ejecutar-ruta-observacion">
                    {parada.observacionEntrega}
                  </p>
                )}

                {parada.estadoEjecucion === 'Reprogramada' &&
                  parada.pedidoAsociados.length === 0 && (
                    <p className="ejecutar-ruta-observacion">
                      Pedido reprogramado: volvió al listado de pedidos
                      disponibles.
                    </p>
                  )}

                {!cerrada && rutaActual.estado === 'En_Curso' && (
                  <div className="ejecutar-ruta-acciones">
                    <input
                      type="text"
                      value={observaciones[parada.id] ?? ''}
                      onChange={(event) =>
                        setObservaciones((prev) => ({
                          ...prev,
                          [parada.id]: event.target.value,
                        }))
                      }
                      placeholder="Observación opcional"
                      aria-label={`Observación de la parada ${parada.orden}`}
                      disabled={processingStop !== null}
                    />
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => void registrar(parada, 'Entregado')}
                      disabled={processingStop !== null}
                    >
                      <CheckCircle2 size={15} />
                      Entregado
                    </button>
                    <button
                      type="button"
                      className="btn-secondary btn-secondary--danger"
                      onClick={() => void registrar(parada, 'Fallido')}
                      disabled={processingStop !== null}
                    >
                      <XCircle size={15} />
                      Fallido
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => void solicitarReprogramacion(parada)}
                      disabled={processingStop !== null}
                    >
                      <RefreshCw size={15} />
                      Reprogramar
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <div className="ejecutar-ruta-footer">
        <button
          type="button"
          className="btn-secondary"
          onClick={onClose}
          disabled={isFinishing}
        >
          Cerrar
        </button>
        {rutaActual.estado === 'En_Curso' && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => void terminar()}
            disabled={!puedeTerminar}
            title={
              todasCerradas
                ? 'Terminar la ruta'
                : 'Registra todas las paradas antes de terminar'
            }
          >
            <Flag size={16} />
            {isFinishing ? 'Terminando...' : 'Terminar ruta'}
          </button>
        )}
      </div>
    </div>
  );
}
