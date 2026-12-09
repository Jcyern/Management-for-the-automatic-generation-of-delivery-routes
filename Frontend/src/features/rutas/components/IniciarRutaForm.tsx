import { useState, type FormEvent } from 'react';
import { useVehiculos } from '../../vehiculos/hooks/useVehiculos';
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
 * Form that starts an assigned route after the driver selects a vehicle.
 *
 * The backend still validates capacity, fleet ownership and route state.
 */
export function IniciarRutaForm({
  ruta,
  onStarted,
  onCancel,
}: IniciarRutaFormProps) {
  const { vehiculos, isLoading, error } = useVehiculos();
  const [idVehiculo, setIdVehiculo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!idVehiculo || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await rutasService.iniciarRuta(ruta.id, Number(idVehiculo));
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
        Selecciona el vehículo para iniciar la ruta #{ruta.id}.
      </p>

      {error && <div className="alert-error">{error}</div>}

      <div className="form-group">
        <label htmlFor="iniciar-vehiculo">Vehículo</label>
        <select
          id="iniciar-vehiculo"
          value={idVehiculo}
          onChange={(event) => {
            setIdVehiculo(event.target.value);
            setSubmitError(null);
          }}
          disabled={isSubmitting || isLoading}
          required
        >
          <option value="">
            {isLoading ? 'Cargando vehículos...' : 'Selecciona un vehículo'}
          </option>
          {vehiculos.map((vehiculo) => (
            <option key={vehiculo.id} value={vehiculo.id}>
              {`Vehículo #${vehiculo.id} · ${vehiculo.flota.nombre} · ${vehiculo.capacidad} pedidos`}
            </option>
          ))}
        </select>
      </div>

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
          disabled={isSubmitting || isLoading || idVehiculo === ''}
        >
          {isSubmitting ? 'Iniciando...' : 'Iniciar ruta'}
        </button>
      </div>
    </form>
  );
}
