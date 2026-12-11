import { Pencil, Trash2, X } from 'lucide-react';
import type { Ruta } from '../types/ruta';
import {
  describirCriteriosSolicitados,
  parsearSolicitudCambio,
} from '../utils/solicitudCambio';

interface NotificacionRutaRechazadaProps {
  /** Rejected route that requires coordinator action. */
  ruta: Ruta;

  /** Zones used to resolve the names suggested by the supervisor. */
  zonas?: Array<{ id: number; nombre: string }>;

  /** Opens the route editor prefilled with the requested criteria. */
  onEdit?: () => void;

  /** Deletes the rejected route. */
  onDelete: () => void;

  /** Dismisses the notification after it was reviewed. */
  onDismiss: () => void;
}

function formatearFecha(iso?: string): string {
  if (!iso) return 'Sin fecha';
  return new Date(iso).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Shows the supervisor rejection or adjustment request of a coordinator route
 * with the next actions.
 */
export function NotificacionRutaRechazada({
  ruta,
  zonas = [],
  onEdit,
  onDelete,
  onDismiss,
}: NotificacionRutaRechazadaProps) {
  const solicitud = parsearSolicitudCambio(ruta.validada?.observaciones);
  const criterios = solicitud
    ? describirCriteriosSolicitados(solicitud, zonas)
    : [];

  return (
    <article className="ruta-notificacion">
      <div className="ruta-notificacion-body">
        <div className="ruta-notificacion-head">
          <strong>
            {solicitud
              ? `Ajuste solicitado · Ruta #${ruta.id}`
              : `Ruta #${ruta.id} rechazada`}
          </strong>
          <span>{formatearFecha(ruta.validada?.fecha)}</span>
        </div>

        {solicitud ? (
          <>
            <p>
              La supervisión solicita revisar estos criterios de equilibrio:
            </p>
            <ul className="ruta-solicitud-criterios">
              {criterios.map((criterio) => (
                <li key={criterio}>{criterio}</li>
              ))}
            </ul>
            {solicitud.observaciones && <p>{solicitud.observaciones}</p>}
          </>
        ) : (
          <p>
            {ruta.validada?.observaciones?.trim() ||
              'El supervisor rechazó esta ruta sin observaciones adicionales.'}
          </p>
        )}
      </div>

      <div className="ruta-notificacion-actions">
        {onEdit && (
          <button type="button" className="btn-secondary" onClick={onEdit}>
            <Pencil size={14} />
            Editar ruta
          </button>
        )}
        <button
          type="button"
          className="btn-secondary ruta-validacion-rechazar"
          onClick={onDelete}
        >
          <Trash2 size={14} />
          Eliminar
        </button>
        <button
          type="button"
          className="btn-icon"
          title="Descartar notificación"
          aria-label={`Descartar notificación de la ruta ${ruta.id}`}
          onClick={onDismiss}
        >
          <X size={15} />
        </button>
      </div>
    </article>
  );
}
