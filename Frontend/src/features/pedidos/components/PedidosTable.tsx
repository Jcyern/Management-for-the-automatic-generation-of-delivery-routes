import { ArrowUp, ArrowDown, Pencil, Trash2 } from 'lucide-react';
import type { Pedido } from '../types/pedido';
import type { PedidoSortKey, SortDirection } from '../hooks/usePedidos';
import {
  TIPO_ENTREGA_LABELS,
  PRIORIDAD_LABELS,
  ESTADO_LABELS,
} from '../constants/pedidoLabels';
import './PedidosTable.css';

interface PedidosTableProps {
  /** Orders to display (already paginated). */
  pedidos: Pedido[];

  /** Current sort key. */
  sortKey: PedidoSortKey;

  /** Current sort direction. */
  sortDirection: SortDirection;

  /** Callback fired when a sortable column header is clicked. */
  onSort: (key: PedidoSortKey) => void;

  /** Callback fired when the user chooses to edit an order. */
  onEdit?: (pedido: Pedido) => void;

  /** Callback fired when the user chooses to delete an order. */
  onDelete?: (pedido: Pedido) => void;

  /** Whether the current user may modify a specific order. */
  canModify?: (pedido: Pedido) => boolean;
}

/**
 * Formats the order coordinates when both values are present.
 *
 * @param pedido Delivery order.
 * @returns `"lat, lon"` or `null` when the order has no coordinates.
 */
function formatCoordenadas(pedido: Pedido): string | null {
  if (pedido.latitud === null || pedido.longitud === null) {
    return null;
  }
  return `${pedido.latitud.toFixed(5)}, ${pedido.longitud.toFixed(5)}`;
}

/**
 * Table that displays delivery orders with sortable columns.
 */
export function PedidosTable({
  pedidos,
  sortKey,
  sortDirection,
  onSort,
  onEdit,
  onDelete,
  canModify,
}: PedidosTableProps) {
  const showActions = Boolean(onEdit || onDelete);
  const renderSortIcon = (key: PedidoSortKey) => {
    if (key !== sortKey) return null;
    return sortDirection === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
  };

  const header = (label: string, key?: PedidoSortKey) => (
    <th
      className={key ? 'sortable' : ''}
      onClick={key ? () => onSort(key) : undefined}
    >
      <span className="th-content">
        {label}
        {key && renderSortIcon(key)}
      </span>
    </th>
  );

  if (pedidos.length === 0) {
    return (
      <div className="table-empty">
        No hay pedidos que coincidan con los filtros aplicados.
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="pedidos-table">
        <thead>
          <tr>
            {header('ID', 'id')}
            {header('Centro')}
            {header('Destinatario', 'destinatario')}
            {header('Tipo')}
            {header('Prioridad', 'prioridad')}
            {header('Estado', 'estado')}
            {header('Fecha prevista', 'fechaPrevista')}
            {showActions && header('Acciones')}
          </tr>
        </thead>
        <tbody>
          {pedidos.map((p) => {
            const coordenadas = formatCoordenadas(p);

            return (
              <tr key={p.id}>
                <td className="cell-id">{p.id}</td>
                <td className="cell-centro">{p.centroNombre}</td>
                <td>
                  <div className="cell-destinatario">{p.destinatario}</div>
                  <div className="cell-ubicacion">
                    <span className="cell-direccion">{p.direccion}</span>
                    {coordenadas && (
                      <span
                        className="cell-coords"
                        title={`Coordenadas: ${coordenadas}`}
                        aria-label={`Coordenadas: ${coordenadas}`}
                      >
                        {coordenadas}
                      </span>
                    )}
                  </div>
                </td>
                <td>{TIPO_ENTREGA_LABELS[p.tipoEntrega]}</td>
                <td>
                  <span className={`badge badge--${p.prioridad}`}>
                    {PRIORIDAD_LABELS[p.prioridad]}
                  </span>
                </td>
                <td>
                  <span className={`badge badge--estado-${p.estado}`}>
                    {ESTADO_LABELS[p.estado]}
                  </span>
                </td>
                <td className="cell-fecha">
                  {new Date(p.fechaPrevista).toLocaleString('es-ES', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                {showActions && (
                  <td className="cell-actions">
                    {canModify?.(p) && (
                      <div className="table-actions">
                        {onEdit && (
                          <button
                            type="button"
                            className="btn-icon"
                            title="Editar pedido"
                            aria-label={`Editar pedido ${p.id}`}
                            onClick={() => onEdit(p)}
                          >
                            <Pencil size={15} />
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            className="btn-icon btn-icon--danger"
                            title="Eliminar pedido"
                            aria-label={`Eliminar pedido ${p.id}`}
                            onClick={() => onDelete(p)}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}