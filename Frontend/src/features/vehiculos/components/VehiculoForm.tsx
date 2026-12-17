import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useFlotas } from '../../flotas/hooks/useFlotas';
import type { Vehiculo, VehiculoInput } from '../types/vehiculo';
import './VehiculoForm.css';

interface VehiculoFormProps {
  /** Existing vehicle to edit, or undefined to create a new one. */
  initial?: Vehiculo;

  /** Callback fired with the validated form data. */
  onSubmit: (data: VehiculoInput) => void;

  /** Callback fired when the user cancels. */
  onCancel: () => void;

  /** Whether the submit is currently in progress. */
  isSubmitting?: boolean;
}

/**
 * Form for creating and editing vehicles.
 *
 * Validates that the capacity is a positive integer and that a fleet is
 * selected. Business rules such as the fleet existing are enforced by the
 * backend.
 */
export function VehiculoForm({
  initial,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: VehiculoFormProps) {
  const {
    flotas,
    isLoading: flotasLoading,
    error: flotasError,
  } = useFlotas();

  const [capacidad, setCapacidad] = useState(
    initial ? String(initial.capacidad) : '',
  );
  const [idFlota, setIdFlota] = useState(
    initial ? String(initial.flota.id) : '',
  );
  const [error, setError] = useState<string | null>(null);

  const clearError = () => {
    if (error) setError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const capacidadNum = Number(capacidad.trim());
    if (
      !capacidad.trim() ||
      !Number.isInteger(capacidadNum) ||
      capacidadNum <= 0
    ) {
      setError('La capacidad debe ser un número entero mayor a 0.');
      return;
    }

    const flotaId = Number(idFlota);
    if (!idFlota || !Number.isInteger(flotaId) || flotaId <= 0) {
      setError('Selecciona una flota.');
      return;
    }

    onSubmit({ capacidad: capacidadNum, idFlota: flotaId });
  };

  const sinFlotas = !flotasLoading && flotas.length === 0;

  return (
    <form className="vehiculo-form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="vehiculo-capacidad">Cantidad de pedidos</label>
        <input
          id="vehiculo-capacidad"
          type="number"
          min="1"
          step="1"
          value={capacidad}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            setCapacidad(event.target.value);
            clearError();
          }}
          placeholder="Ej. 10"
          disabled={isSubmitting}
          aria-invalid={Boolean(error)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="vehiculo-flota">Flota</label>
        <select
          id="vehiculo-flota"
          value={idFlota}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
            setIdFlota(event.target.value);
            clearError();
          }}
          disabled={isSubmitting || flotasLoading || sinFlotas}
        >
          <option value="" disabled>
            Selecciona una flota
          </option>
          {flotas.map((flota) => (
            <option key={flota.id} value={String(flota.id)}>
              {flota.nombre}
            </option>
          ))}
        </select>
        {flotasLoading && (
          <span className="vehiculo-form-hint">Cargando flotas...</span>
        )}
        {flotasError && (
          <span className="vehiculo-form-hint">{flotasError}</span>
        )}
        {sinFlotas && (
          <span className="vehiculo-form-hint">
            No hay flotas registradas. Crea una flota primero.
          </span>
        )}
      </div>

      {error && <span className="form-error">{error}</span>}

      <div className="vehiculo-form-actions">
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
          disabled={isSubmitting || flotasLoading || sinFlotas}
        >
          {isSubmitting
            ? 'Guardando...'
            : initial
              ? 'Guardar cambios'
              : 'Crear vehículo'}
        </button>
      </div>
    </form>
  );
}
