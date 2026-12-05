import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { ApiError } from '../../../lib/apiClient';
import { rutasService } from '../services/rutasService';
import type { Ruta, RutaParada } from '../types/ruta';

interface ValidarRutaModalProps {
  /** Route selected for validation, or null when the modal is closed. */
  ruta: Ruta | null;

  /** Called after a successful approval or rejection. */
  onValidated: (aprobado: boolean) => void;

  /** Called when the supervisor cancels the validation. */
  onCancel: () => void;
}

function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function resumirParada(parada: RutaParada): string {
  const pedido = parada.pedidoAsociados[0];
  if (!pedido) return `Parada #${parada.orden}`;
  return `#${pedido.id} · ${pedido.destinatario}`;
}

/**
 * Displays a route review with its stops, observations and supervisor
 * approve/reject actions.
 */
export function ValidarRutaModal({
  ruta,
  onValidated,
  onCancel,
}: ValidarRutaModalProps) {
  const [detalle, setDetalle] = useState<Ruta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ruta) return;

    let cancelled = false;

    rutasService
      .getById(ruta.id)
      .then((data) => {
        if (!cancelled) setDetalle(data);
      })
      .catch((fetchError) => {
        if (!cancelled) {
          setError(
            fetchError instanceof ApiError
              ? fetchError.message
              : 'Error al cargar el detalle de la ruta',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ruta]);

  const rutaVisible = detalle ?? ruta;
  const paradas = detalle?.paradas ?? [];
  const distanciaTotal = paradas.reduce(
    (total, parada) => total + (parada.distanciaDesdeAnteriorKm ?? 0),
    0,
  );
  const tiempoTotal = paradas.reduce(
    (total, parada) => total + (parada.tiempoEstimadoMin ?? 0),
    0,
  );

  const handleDecision = async (aprobadoRechazado: boolean) => {
    if (!ruta) return;

    setIsSaving(true);
    setError(null);
    try {
      await rutasService.validate(ruta.id, {
        fecha: new Date().toISOString(),
        observaciones: observaciones.trim() || undefined,
        aprobadoRechazado,
      });
      onValidated(aprobadoRechazado);
    } catch (saveError) {
      setError(
        saveError instanceof ApiError
          ? saveError.message
          : 'Error al guardar la validación',
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (!rutaVisible) return null;

  return (
    <div className="ruta-validacion">
      <div className="ruta-validacion-resumen">
        <div>
          <span className="ruta-validacion-label">Ruta</span>
          <strong>#{rutaVisible.id}</strong>
        </div>
        <div>
          <span className="ruta-validacion-label">Fecha</span>
          <strong>{formatearFecha(rutaVisible.fechaRealizacion)}</strong>
        </div>
        <div>
          <span className="ruta-validacion-label">Pedidos</span>
          <strong>{rutaVisible.cantidadTotalPedidos}</strong>
        </div>
        <div>
          <span className="ruta-validacion-label">Zonas</span>
          <strong>{rutaVisible.zonasCubiertas.length}</strong>
        </div>
      </div>

      {isLoading ? (
        <div className="page-loading">Cargando detalle...</div>
      ) : paradas.length > 0 ? (
        <>
          <div className="ruta-validacion-metricas">
            <span>{distanciaTotal.toFixed(1)} km estimados</span>
            <span>{tiempoTotal} min estimados</span>
          </div>

          <ol className="ruta-validacion-paradas">
            {paradas.map((parada) => {
              const pedido = parada.pedidoAsociados[0];
              return (
                <li key={parada.id}>
                  <div>
                    <strong>{resumirParada(parada)}</strong>
                    {pedido && (
                      <span>
                        {pedido.direccion} · {pedido.tipoEntrega}
                      </span>
                    )}
                  </div>
                  <span className="ruta-validacion-parada-metrica">
                    {parada.distanciaDesdeAnteriorKm?.toFixed(1) ?? '0'} km ·{' '}
                    {parada.tiempoEstimadoMin ?? 0} min
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <p className="ruta-validacion-vacia">
          Esta ruta no tiene paradas registradas.
        </p>
      )}

      <div className="form-group">
        <label htmlFor="validacion-observaciones">Observaciones</label>
        <textarea
          id="validacion-observaciones"
          rows={3}
          value={observaciones}
          onChange={(event) => setObservaciones(event.target.value)}
          placeholder="Motivo del rechazo o comentarios de aprobación"
          disabled={isSaving}
        />
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="ruta-validacion-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn-secondary ruta-validacion-rechazar"
          onClick={() => handleDecision(false)}
          disabled={isSaving || isLoading}
        >
          <X size={16} />
          Rechazar
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => handleDecision(true)}
          disabled={isSaving || isLoading}
        >
          <Check size={16} />
          {isSaving ? 'Guardando...' : 'Aprobar ruta'}
        </button>
      </div>
    </div>
  );
}
