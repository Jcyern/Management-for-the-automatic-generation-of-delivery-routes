import { useEffect, useState, type FormEvent } from 'react';
import { rutasService } from '../services/rutasService';
import type { RepartidorOption, Ruta } from '../types/ruta';

interface AsignarRutaFormProps {
  /** Route that will be assigned to the selected driver. */
  ruta: Ruta;

  /** Callback fired after the backend confirms the assignment. */
  onAssigned: () => void;

  /** Callback fired when the user cancels the assignment. */
  onCancel: () => void;
}

/**
 * Converts an ISO date to the local value expected by a datetime-local input.
 */
function toLocalInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Obtiene el centro de la ruta a partir del primer pedido.
 */
function obtenerCentroRuta(ruta: Ruta): number | null {
  return ruta.pedidos[0]?.idCentro ?? null;
}

/**
 * Form that assigns a pending route to a delivery driver.
 *
 * The duplicate-assignment conflict is shown inside the form so the modal
 * remains open and the user can choose another driver or route.
 *
 * Only shows drivers that belong to the same distribution center as the route.
 */
export function AsignarRutaForm({
  ruta,
  onAssigned,
  onCancel,
}: AsignarRutaFormProps) {
  const [repartidores, setRepartidores] = useState<RepartidorOption[]>([]);
  const [idRepartidor, setIdRepartidor] = useState('');
  const [fecha, setFecha] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 60 * 60 * 1000)),
  );
  const [isLoadingRepartidores, setIsLoadingRepartidores] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Obtener el centro de la ruta
  const idCentroRuta = obtenerCentroRuta(ruta);

  useEffect(() => {
    let cancelled = false;

    const cargarRepartidores = async () => {
      setIsLoadingRepartidores(true);
      setLoadError(null);

      try {
        const data = await rutasService.getRepartidores();
        // Filtrar repartidores que pertenecen al centro de la ruta
        const filtrados = data.filter((r) =>
          r.centros.some((c) => c.id === idCentroRuta),
        );
        if (!cancelled) setRepartidores(filtrados);
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'No se pudieron cargar los repartidores.',
          );
        }
      } finally {
        if (!cancelled) setIsLoadingRepartidores(false);
      }
    };

    void cargarRepartidores();

    return () => {
      cancelled = true;
    };
  }, [idCentroRuta]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!idRepartidor) {
      setSubmitError('Seleccione un repartidor.');
      return;
    }

    if (!fecha || Number.isNaN(new Date(fecha).getTime())) {
      setSubmitError('La fecha de asignación no es válida.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await rutasService.assign(ruta.id, {
        idRepartidor: Number(idRepartidor),
        fecha: new Date(fecha).toISOString(),
      });
      onAssigned();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'No se pudo asignar la ruta.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Obtener el nombre del centro para mostrarlo
  const nombreCentro = ruta.pedidos[0] ? ` (Centro: ${ruta.pedidos[0].idCentro})` : '';

  return (
    <form className="ruta-edit-form" onSubmit={handleSubmit} noValidate>
      <p className="page-subtitle">
        Asigna la ruta #{ruta.id} a un repartidor disponible{nombreCentro}.
      </p>

      {loadError && <div className="alert-error">{loadError}</div>}

      {repartidores.length === 0 && !isLoadingRepartidores && (
        <div className="alert-error">
          No hay repartidores disponibles en el centro de esta ruta.
        </div>
      )}

      <div className="form-group">
        <label htmlFor="asignar-repartidor">Repartidor</label>
        <select
          id="asignar-repartidor"
          value={idRepartidor}
          onChange={(event) => {
            setIdRepartidor(event.target.value);
            setSubmitError(null);
          }}
          disabled={isSubmitting || isLoadingRepartidores || repartidores.length === 0}
          required
        >
          <option value="">
            {isLoadingRepartidores
              ? 'Cargando repartidores...'
              : repartidores.length === 0
              ? 'No hay repartidores en este centro'
              : 'Seleccione un repartidor'}
          </option>
          {repartidores.map((repartidor) => (
            <option key={repartidor.idUser} value={repartidor.idUser}>
              {repartidor.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="asignar-fecha">Fecha de asignación</label>
        <input
          id="asignar-fecha"
          type="datetime-local"
          value={fecha}
          onChange={(event) => setFecha(event.target.value)}
          disabled={isSubmitting}
          required
        />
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
          disabled={
            isSubmitting || isLoadingRepartidores || idRepartidor === ''
          }
        >
          {isSubmitting ? 'Asignando...' : 'Asignar ruta'}
        </button>
      </div>
    </form>
  );
}
