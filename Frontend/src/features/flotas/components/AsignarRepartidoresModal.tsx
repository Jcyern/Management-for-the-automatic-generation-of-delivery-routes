import { useEffect, useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { repartidoresService } from '../services/repartidoresService';
import type { Flota, RepartidorResumen } from '../types/flota';
import './AsignarRepartidoresModal.css';

interface AsignarRepartidoresModalProps {
  /** Fleet the drivers will be assigned to. */
  flota: Flota;

  /** Whether the modal is open. */
  isOpen: boolean;

  /** Callback fired when the modal should close. */
  onClose: () => void;

  /** Callback fired after a successful reassignment. */
  onReassigned: () => void;
}

/**
 * Modal that lists every delivery driver and lets the admin move them
 * to the selected fleet.
 *
 * Reassignment uses `PUT /repartidor/:idUser` with `{ idFlota }`, so a
 * driver that belonged to another fleet disappears from it.
 */
export function AsignarRepartidoresModal({
  flota,
  isOpen,
  onClose,
  onReassigned,
}: AsignarRepartidoresModalProps) {
  const [repartidores, setRepartidores] = useState<RepartidorResumen[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await repartidoresService.getAll();
        if (!cancelled) {
          setRepartidores(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Error al cargar los repartidores',
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [isOpen, flota.id]);

  const handleAsignar = async (repartidor: RepartidorResumen) => {
    setSubmittingId(repartidor.idUser);
    setError(null);
    setOk(null);

    try {
      await repartidoresService.reasignarFlota(repartidor.idUser, flota.id);
      setRepartidores((prev) =>
        prev.map((item) =>
          item.idUser === repartidor.idUser
            ? { ...item, flota: { id: flota.id, nombre: flota.nombre } }
            : item,
        ),
      );
      setOk(`"${repartidor.nombre}" asignado a "${flota.nombre}".`);
      onReassigned();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error al asignar el repartidor',
      );
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      title={`Repartidores de "${flota.nombre}"`}
      onClose={onClose}
      footer={
        <button type="button" className="btn-secondary" onClick={onClose}>
          Cerrar
        </button>
      }
    >
      <p className="asignar-repartidores-hint">
        Selecciona un repartidor para moverlo a esta flota. Si pertenece a
        otra, se reasignará automáticamente.
      </p>

      {error && (
        <span className="asignar-repartidores-error">{error}</span>
      )}
      {ok && <span className="asignar-repartidores-ok">{ok}</span>}

      {isLoading ? (
        <span className="asignar-repartidores-hint">Cargando...</span>
      ) : repartidores.length === 0 ? (
        <span className="asignar-repartidores-vacio">
          No hay repartidores registrados.
        </span>
      ) : (
        <table className="asignar-repartidores-tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Edad</th>
              <th>Flota actual</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {repartidores.map((repartidor) => {
              const yaEnFlota = repartidor.flota.id === flota.id;
              const isSubmitting = submittingId === repartidor.idUser;

              return (
                <tr key={repartidor.idUser}>
                  <td>{repartidor.nombre}</td>
                  <td>{repartidor.edad}</td>
                  <td>{repartidor.flota.nombre}</td>
                  <td>
                    <button
                      type="button"
                      className="asignar-repartidores-btn"
                      onClick={() => handleAsignar(repartidor)}
                      disabled={yaEnFlota || isSubmitting}
                    >
                      {yaEnFlota
                        ? 'En esta flota'
                        : isSubmitting
                          ? 'Asignando...'
                          : 'Asignar aquí'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
