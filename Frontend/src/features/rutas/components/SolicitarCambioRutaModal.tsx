import { useState, type FormEvent } from 'react';
import { ApiError } from '../../../lib/apiClient';
import { useZonas } from '../../zonas/hooks/useZonas';
import { rutasService } from '../services/rutasService';
import type { Ruta } from '../types/ruta';

interface SolicitarCambioRutaModalProps {
  /** Route whose balance criteria will be reviewed. */
  ruta: Ruta;

  /** Called after the supervisor request is persisted. */
  onRequested: () => void;

  /** Called when the supervisor cancels. */
  onCancel: () => void;
}

/**
 * Lets a supervisor ask the coordinator to review one or more of the route
 * balance criteria. The suggestion is optional: the coordinator can decide the
 * final values when regenerating the route.
 */
export function SolicitarCambioRutaModal({
  ruta,
  onRequested,
  onCancel,
}: SolicitarCambioRutaModalProps) {
  const { zonas, isLoading: isLoadingZonas, error: zonasError } = useZonas();
  const [cambiarProporcion, setCambiarProporcion] = useState(false);
  const [cambiarCantidad, setCambiarCantidad] = useState(false);
  const [cambiarZonas, setCambiarZonas] = useState(false);
  const [proporcion, setProporcion] = useState(
    Number.isFinite(ruta.proporcionPedidosTipoEntrega)
      ? String(ruta.proporcionPedidosTipoEntrega)
      : '',
  );
  const [cantidad, setCantidad] = useState(
    Number.isFinite(ruta.cantidadTotalPedidos)
      ? String(ruta.cantidadTotalPedidos)
      : '',
  );
  const [zonasSeleccionadas, setZonasSeleccionadas] = useState<number[]>(
    ruta.zonasCubiertas.map((zona) => zona.id),
  );
  const [observaciones, setObservaciones] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleZona = (idZona: number) => {
    setZonasSeleccionadas((actuales) =>
      actuales.includes(idZona)
        ? actuales.filter((id) => id !== idZona)
        : [...actuales, idZona],
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!cambiarProporcion && !cambiarCantidad && !cambiarZonas) {
      setError('Selecciona al menos un criterio de equilibrio para ajustar.');
      return;
    }

    const proporcionSugerida = Number(proporcion);
    const cantidadSugerida = Number(cantidad);

    if (
      cambiarProporcion &&
      (!Number.isFinite(proporcionSugerida) ||
        proporcionSugerida < 1 ||
        proporcionSugerida > 100)
    ) {
      setError('La proporción sugerida debe estar entre 1 y 100.');
      return;
    }

    if (
      cambiarCantidad &&
      (!Number.isFinite(cantidadSugerida) || cantidadSugerida < 1)
    ) {
      setError('La cantidad sugerida de pedidos debe ser mayor que cero.');
      return;
    }

    setIsSaving(true);
    try {
      await rutasService.solicitarCambio(ruta.id, {
        cambiarProporcion,
        cambiarCantidad,
        cambiarZonas,
        ...(cambiarProporcion
          ? { proporcionSugerida: Math.round(proporcionSugerida) }
          : {}),
        ...(cambiarCantidad
          ? { cantidadSugerida: Math.round(cantidadSugerida) }
          : {}),
        ...(cambiarZonas ? { zonasSugeridasIds: zonasSeleccionadas } : {}),
        ...(observaciones.trim()
          ? { observaciones: observaciones.trim() }
          : {}),
      });
      onRequested();
    } catch (saveError) {
      setError(
        saveError instanceof ApiError
          ? saveError.message
          : 'Error al enviar la solicitud de ajuste',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="ruta-solicitud" onSubmit={handleSubmit}>
      <p className="ruta-solicitud-intro">
        Indica al coordinador qué criterios de equilibrio debe revisar al
        regenerar la ruta.
      </p>

      <label className="ruta-solicitud-opcion">
        <input
          type="checkbox"
          checked={cambiarProporcion}
          onChange={(event) => setCambiarProporcion(event.target.checked)}
          disabled={isSaving}
        />
        Proporción de pedidos clasificados
      </label>
      {cambiarProporcion && (
        <div className="form-group ruta-solicitud-campo">
          <label htmlFor="solicitud-proporcion">Proporción sugerida (%)</label>
          <input
            id="solicitud-proporcion"
            type="number"
            min={1}
            max={100}
            value={proporcion}
            onChange={(event) => setProporcion(event.target.value)}
            disabled={isSaving}
          />
        </div>
      )}

      <label className="ruta-solicitud-opcion">
        <input
          type="checkbox"
          checked={cambiarCantidad}
          onChange={(event) => setCambiarCantidad(event.target.checked)}
          disabled={isSaving}
        />
        Cantidad total de pedidos
      </label>
      {cambiarCantidad && (
        <div className="form-group ruta-solicitud-campo">
          <label htmlFor="solicitud-cantidad">Cantidad sugerida</label>
          <input
            id="solicitud-cantidad"
            type="number"
            min={1}
            value={cantidad}
            onChange={(event) => setCantidad(event.target.value)}
            disabled={isSaving}
          />
        </div>
      )}

      <label className="ruta-solicitud-opcion">
        <input
          type="checkbox"
          checked={cambiarZonas}
          onChange={(event) => setCambiarZonas(event.target.checked)}
          disabled={isSaving}
        />
        Zonas cubiertas
      </label>
      {cambiarZonas && (
        <div className="form-group ruta-solicitud-campo">
          <span>Zonas sugeridas</span>
          {isLoadingZonas ? (
            <p className="ruta-edit-zonas-status">Cargando zonas...</p>
          ) : zonasError ? (
            <p className="alert-error">{zonasError}</p>
          ) : zonas.length === 0 ? (
            <p className="ruta-edit-zonas-status">No hay zonas registradas.</p>
          ) : (
            <div className="ruta-edit-zonas">
              {zonas.map((zona) => (
                <label key={zona.id} htmlFor={`solicitud-zona-${zona.id}`}>
                  <input
                    id={`solicitud-zona-${zona.id}`}
                    type="checkbox"
                    checked={zonasSeleccionadas.includes(zona.id)}
                    onChange={() => toggleZona(zona.id)}
                    disabled={isSaving}
                  />
                  {zona.nombre}
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="form-group">
        <label htmlFor="solicitud-observaciones">Observaciones</label>
        <textarea
          id="solicitud-observaciones"
          rows={3}
          value={observaciones}
          onChange={(event) => setObservaciones(event.target.value)}
          placeholder="Explica al coordinador cómo equilibrar la ruta"
          maxLength={500}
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
        <button type="submit" className="btn-primary" disabled={isSaving}>
          {isSaving ? 'Enviando...' : 'Enviar solicitud'}
        </button>
      </div>
    </form>
  );
}
