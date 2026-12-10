import { useState, type FormEvent } from 'react';
import { ApiError } from '../../../lib/apiClient';
import { rutasService } from '../services/rutasService';
import type { Ruta } from '../types/ruta';

interface IniciarRutaFormProps {
  /** Route assigned to the authenticated driver. */
  ruta: Ruta;

  /** Callback fired after the route starts. */
  onStarted: () => void;

  /** Callback fired when the driver cancels. */
  onCancel: () => void;
}

/**
 * Confirmation shown to the driver to start an assigned route.
 *
 * The vehicle was already selected and validated when the route was
 * generated, so the driver only has to confirm the start.
 */
export function IniciarRutaForm({
  ruta,
  onStarted,
  onCancel,
}: IniciarRutaFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await rutasService.iniciarRuta(ruta.id);
      onStarted();
    } catch (caught) {
      setSubmitError(
        caught instanceof ApiError
          ? caught.message
          : 'No se pudo iniciar la ruta.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="ruta-edit-form" onSubmit={handleSubmit} noValidate>
      <p className="page-subtitle">
        ¿Listo para iniciar la ruta #{ruta.id}? Confirma para comenzar.
      </p>

      <p className="page-subtitle">
        {ruta.vehiculo
          ? `Vehículo #${ruta.vehiculo.id} · capacidad ${ruta.vehiculo.capacidad} pedidos`
          : 'Esta ruta no tiene vehículo asignado.'}
      </p>

      {submitError && <div className="alert-error">{submitError}</div>}

      <div className="pedido-form-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="btn-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Iniciando...' : 'Iniciar ruta'}
        </button>
      </div>
    </form>
  );
}
