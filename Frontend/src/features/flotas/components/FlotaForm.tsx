import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { Flota, FlotaInput } from '../types/flota';
import './FlotaForm.css';

interface FlotaFormProps {
  /** Existing fleet to edit, or undefined to create a new one. */
  initial?: Flota;

  /** Callback fired with the validated form data. */
  onSubmit: (data: FlotaInput) => void;

  /** Callback fired when the user cancels. */
  onCancel: () => void;

  /** Whether the submit is currently in progress. */
  isSubmitting?: boolean;
}

/**
 * Form for creating and editing fleets.
 *
 * Validates that the name is not empty before calling `onSubmit`.
 * Business rules such as duplicate names are enforced by the backend.
 */
export function FlotaForm({
  initial,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: FlotaFormProps) {
  const [nombre, setNombre] = useState(initial?.nombre ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleNombreChange = (event: ChangeEvent<HTMLInputElement>) => {
    setNombre(event.target.value);
    if (error) setError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    const trimmed = nombre.trim();
    if (!trimmed) {
      setError('El nombre es obligatorio.');
      return;
    }

    onSubmit({ nombre: trimmed });
  };

  return (
    <form className="flota-form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="flota-nombre">Nombre</label>
        <input
          id="flota-nombre"
          type="text"
          value={nombre}
          onChange={handleNombreChange}
          placeholder="Ej. Flota Cerro"
          disabled={isSubmitting}
          aria-invalid={Boolean(error)}
        />
        {error && <span className="form-error">{error}</span>}
      </div>

      <div className="flota-form-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting
            ? 'Guardando...'
            : initial
              ? 'Guardar cambios'
              : 'Crear flota'}
        </button>
      </div>
    </form>
  );
}
