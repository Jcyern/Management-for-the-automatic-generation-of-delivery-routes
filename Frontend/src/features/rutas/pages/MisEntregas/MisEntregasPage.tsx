import { useEffect, useState } from 'react';
import {
  DataTable,
  type DataTableColumn,
} from '../../../../components/common/DataTable';
import { ApiError } from '../../../../lib/apiClient';
import { rutasService } from '../../services/rutasService';
import type { Ruta } from '../../types/ruta';

interface EntregaHistorial {
  id: string;
  idRuta: number;
  destinatario: string;
  direccion: string;
  estado: string;
  fechaEntrega: string;
  fechaPrevista: string;
  puntualidad: 'En tiempo' | 'Fuera de tiempo' | 'No aplica';
  observacion: string | null;
}

const COLUMNS: DataTableColumn<EntregaHistorial>[] = [
  {
    id: 'ruta',
    header: 'Ruta',
    accessor: (fila) => fila.idRuta,
    render: (fila) => <span className="cell-id">#{fila.idRuta}</span>,
  },
  {
    id: 'destinatario',
    header: 'Destinatario',
    accessor: (fila) => fila.destinatario,
    render: (fila) => (
      <span className="cell-destinatario">{fila.destinatario}</span>
    ),
  },
  {
    id: 'direccion',
    header: 'Dirección',
    accessor: (fila) => fila.direccion,
  },
  {
    id: 'resultado',
    header: 'Resultado',
    accessor: (fila) => fila.estado,
    render: (fila) => (
      <span
        className={`badge ${
          fila.estado === 'Entregado'
            ? 'badge--estado-entregado'
            : 'badge--estado-fallido'
        }`}
      >
        {fila.estado}
      </span>
    ),
  },
  {
    id: 'fechaEntrega',
    header: 'Fecha de entrega',
    accessor: (fila) => new Date(fila.fechaEntrega),
    sortType: 'date',
    render: (fila) => formatearFecha(fila.fechaEntrega),
  },
  {
    id: 'puntualidad',
    header: 'Puntualidad',
    accessor: (fila) => fila.puntualidad,
    render: (fila) => (
      <span
        className={`badge ${
          fila.puntualidad === 'En tiempo'
            ? 'badge--estado-entregado'
            : fila.puntualidad === 'Fuera de tiempo'
              ? 'badge--estado-fallido'
              : 'badge--estado-pendiente'
        }`}
      >
        {fila.puntualidad}
      </span>
    ),
  },
  {
    id: 'observacion',
    header: 'Observación',
    accessor: (fila) => fila.observacion ?? '',
    render: (fila) => fila.observacion || 'Sin observación',
  },
];

/**
 * Converts an ISO date to a localized date and time string.
 *
 * @param valor ISO date string.
 * @returns Localized date label.
 */
function formatearFecha(valor: string): string {
  return new Date(valor).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Builds the driver delivery history from the routes assigned to them.
 *
 * @param rutas Routes returned by `GET /ruta/mis-rutas`.
 * @returns One row per delivered or failed order.
 */
function construirHistorial(rutas: Ruta[]): EntregaHistorial[] {
  return rutas.flatMap((ruta) =>
    (ruta.paradas ?? []).flatMap((parada) =>
      parada.pedidoAsociados
        .filter(
          (pedido) =>
            pedido.fechaEntrega !== null &&
            (pedido.estado === 'Entregado' || pedido.estado === 'Fallido'),
        )
        .map((pedido) => ({
          id: `${ruta.id}-${pedido.id}`,
          idRuta: ruta.id,
          destinatario: pedido.destinatario,
          direccion: pedido.direccion,
          estado: pedido.estado,
          fechaEntrega: pedido.fechaEntrega as string,
          fechaPrevista: pedido.fechaPrevista,
          puntualidad:
            pedido.estado === 'Entregado'
              ? new Date(pedido.fechaEntrega as string) <=
                new Date(pedido.fechaPrevista)
                ? 'En tiempo'
                : 'Fuera de tiempo'
              : 'No aplica',
          observacion: parada.observacionEntrega,
        })),
    ),
  );
}

/**
 * Page where a delivery driver reviews their own delivery history.
 */
export function MisEntregasPage() {
  const [entregas, setEntregas] = useState<EntregaHistorial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const rutas = await rutasService.getMisRutas();
        if (!cancelled) setEntregas(construirHistorial(rutas));
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : 'No se pudo cargar tu historial de entregas.',
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="rutas-container">
      <header>
        <h1 className="page-title">Mis entregas</h1>
        <p className="page-subtitle">
          Historial de pedidos entregados y fallidos en tus rutas.
        </p>
      </header>

      {error && <div className="alert-error">{error}</div>}

      <DataTable
        columns={COLUMNS}
        data={entregas}
        getRowId={(fila) => fila.id}
        isLoading={isLoading}
        emptyMessage="Aún no tienes entregas registradas."
        ariaLabel="Historial de entregas"
      />
    </div>
  );
}
