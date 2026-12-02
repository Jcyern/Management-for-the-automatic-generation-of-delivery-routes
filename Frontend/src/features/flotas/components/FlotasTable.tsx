import { Eye, Pencil, Trash2, Users } from 'lucide-react';
import type { Flota } from '../types/flota';
import './FlotasTable.css';

interface FlotasTableProps {
  /** Fleets to display. */
  flotas: Flota[];

  /** Whether the current user can edit, delete and assign drivers. */
  canManage: boolean;

  /** Callback fired when the user wants to see a fleet's detail. */
  onDetail: (flota: Flota) => void;

  /** Callback fired when the user wants to assign drivers to a fleet. */
  onAsignar: (flota: Flota) => void;

  /** Callback fired when the user wants to edit a fleet. */
  onEdit: (flota: Flota) => void;

  /** Callback fired when the user wants to delete a fleet. */
  onDelete: (flota: Flota) => void;
}

/**
 * Table that lists the available fleets.
 *
 * Shows the number of vehicles and drivers of each fleet. Editing,
 * deleting and assigning drivers are only rendered when `canManage`
 * is true.
 */
export function FlotasTable({
  flotas,
  canManage,
  onDetail,
  onAsignar,
  onEdit,
  onDelete,
}: FlotasTableProps) {
  if (flotas.length === 0) {
    return <div className="flotas-table-empty">No hay flotas registradas.</div>;
  }

  return (
    <div className="flotas-table-wrapper">
      <table className="flotas-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Vehículos</th>
            <th>Repartidores</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {flotas.map((flota) => (
            <tr key={flota.id}>
              <td className="cell-id">{flota.id}</td>
              <td className="cell-nombre">{flota.nombre}</td>
              <td>
                <span className="flota-count">{flota.vehiculos.length}</span>
              </td>
              <td>
                <span className="flota-count">{flota.repartidores.length}</span>
              </td>
              <td>
                <div className="cell-actions">
                  <button
                    type="button"
                    className="flota-icon-button"
                    aria-label={`Ver detalle de ${flota.nombre}`}
                    onClick={() => onDetail(flota)}
                  >
                    <Eye size={16} />
                  </button>
                  {canManage && (
                    <>
                      <button
                        type="button"
                        className="flota-icon-button"
                        aria-label={`Asignar repartidores a ${flota.nombre}`}
                        onClick={() => onAsignar(flota)}
                      >
                        <Users size={16} />
                      </button>
                      <button
                        type="button"
                        className="flota-icon-button"
                        aria-label={`Editar ${flota.nombre}`}
                        onClick={() => onEdit(flota)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="flota-icon-button flota-icon-button--danger"
                        aria-label={`Eliminar ${flota.nombre}`}
                        onClick={() => onDelete(flota)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
