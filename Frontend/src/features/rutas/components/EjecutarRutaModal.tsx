import { useState } from 'react';
import { CheckCircle2, Flag, MapPin, XCircle } from 'lucide-react';
import { ApiError } from '../../../lib/apiClient';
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
};

/**
 * Returns whether a stop already has a final delivery result.
 *
 * @param estado Current stop state.
 * @returns True when the stop no longer accepts another result.
 */
function paradaCerrada(estado: EstadoParada | null): boolean {
  return estado === 'Visitada' || estado === 'Fallida';
}

/**
 * Modal that lets the assigned driver close every stop and finish the route.
 *
 * Deliveries are registered stop by stop. The finish action remains disabled
 * until every stop has a delivered or failed result.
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
  const todasCerradas =
    paradas.length > 0 && cerradas.length === paradas.length;
  const puedeTerminar =
    rutaActual.estado === 'En_Curso' && todasCerradas && !isFinishing;

  const registrar = async (
    parada: RutaParada,
    estado: EstadoEntrega,
  ) => {
    if (processingStop !== null) return;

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

  const terminar = async () => {
    if (!puedeTerminar) return;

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
