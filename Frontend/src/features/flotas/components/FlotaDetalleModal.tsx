import { Modal } from '../../../components/common/Modal';
import type { Flota } from '../types/flota';
import './FlotaDetalleModal.css';

interface FlotaDetalleModalProps {
  /** Fleet whose detail is being displayed. */
  flota: Flota;

  /** Whether the modal is open. */
  isOpen: boolean;

  /** Callback fired when the modal should close. */
  onClose: () => void;
}

/**
 * Read-only modal that shows the vehicles and drivers of a fleet.
 *
 * The data comes from the already loaded `GET /flota` response, which
 * includes both relations.
 */
export function FlotaDetalleModal({
  flota,
  isOpen,
  onClose,
}: FlotaDetalleModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      title={`Detalle de "${flota.nombre}"`}
      onClose={onClose}
      footer={
        <button type="button" className="btn-secondary" onClick={onClose}>
          Cerrar
        </button>
      }
    >
      <section className="flota-detalle-seccion">
        <h3 className="flota-detalle-titulo">
          Vehículos ({flota.vehiculos.length})
        </h3>
        {flota.vehiculos.length === 0 ? (
          <p className="flota-detalle-vacio">Sin vehículos asignados.</p>
        ) : (
          <table className="flota-detalle-tabla">
            <thead>
              <tr>
                <th>ID</th>
                <th>Capacidad</th>
              </tr>
            </thead>
            <tbody>
              {flota.vehiculos.map((vehiculo) => (
                <tr key={vehiculo.id}>
                  <td>{vehiculo.id}</td>
                  <td>{vehiculo.capacidad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="flota-detalle-seccion">
        <h3 className="flota-detalle-titulo">
          Repartidores ({flota.repartidores.length})
        </h3>
        {flota.repartidores.length === 0 ? (
          <p className="flota-detalle-vacio">Sin repartidores asignados.</p>
        ) : (
          <table className="flota-detalle-tabla">
            <thead>
              <tr>
                <th>ID usuario</th>
                <th>Nombre</th>
                <th>Edad</th>
              </tr>
            </thead>
            <tbody>
              {flota.repartidores.map((repartidor) => (
                <tr key={repartidor.idUser}>
                  <td>{repartidor.idUser}</td>
                  <td>{repartidor.nombre}</td>
                  <td>{repartidor.edad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Modal>
  );
}
