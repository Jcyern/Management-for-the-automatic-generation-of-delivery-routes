import { Pencil, Trash2 } from 'lucide-react';
import type { Vehiculo } from '../types/vehiculo';
import './VehiculosTable.css';

interface VehiculosTableProps {
  /** Vehicles to display. */
  vehiculos: Vehiculo[];

  /** Whether the current user can edit and delete vehicles. */
  canManage: boolean;

  /** Callback fired when the user wants to edit a vehicle. */
  onEdit: (vehiculo: Vehiculo) => void;

  /** Callback fired when the user wants to delete a vehicle. */
  onDelete: (vehiculo: Vehiculo) => void;
}

/**
 * Table that lists the available vehicles.
 *
 * The actions column is only rendered when `canManage` is true.
 */
export function VehiculosTable({
  vehiculos,
  canManage,
  onEdit,
  onDelete,
}: VehiculosTableProps) {
  if (vehiculos.length === 0) {
    return (
      <div className="vehiculos-table-empty">
        No hay vehículos registrados.
      </div>
    );
  }

  return (
    <div className="vehiculos-table-wrapper">
      <table className="vehiculos-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Pedidos máx.</th>
            <th>Flota</th>
            {canManage && <th>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {vehiculos.map((vehiculo) => (
            <tr key={vehiculo.id}>
              <td className="cell-id">{vehiculo.id}</td>
              <td className="cell-capacidad">{vehiculo.capacidad} pedidos</td>
              <td className="cell-flota">{vehiculo.flota.nombre}</td>
              {canManage && (
                <td>
                  <div className="cell-actions">
                    <button
                      type="button"
                      className="vehiculo-icon-button"
                      aria-label={`Editar vehículo ${vehiculo.id}`}
                      onClick={() => onEdit(vehiculo)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="vehiculo-icon-button vehiculo-icon-button--danger"
                      aria-label={`Eliminar vehículo ${vehiculo.id}`}
                      onClick={() => onDelete(vehiculo)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
