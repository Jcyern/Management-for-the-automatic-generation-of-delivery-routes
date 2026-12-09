import { Trash2, X } from 'lucide-react';
import type { Ruta } from '../types/ruta';

interface NotificacionRutaRechazadaProps {
  /** Rejected route that requires coordinator action. */
  ruta: Ruta;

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
 * Shows the supervisor rejection of a coordinator route with the next actions.
 */
export function NotificacionRutaRechazada({
  ruta,
  onDelete,
  onDismiss,
}: NotificacionRutaRechazadaProps) {
  return (
    <article className="ruta-notificacion">
      <div className="ruta-notificacion-body">
        <div className="ruta-notificacion-head">
          <strong>Ruta #{ruta.id} rechazada</strong>
          <span>{formatearFecha(ruta.validada?.fecha)}</span>
        </div>
        <p>
          {ruta.validada?.observaciones?.trim() ||
            'El supervisor rechazó esta ruta sin observaciones adicionales.'}
        </p>
      </div>

      <div className="ruta-notificacion-actions">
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
