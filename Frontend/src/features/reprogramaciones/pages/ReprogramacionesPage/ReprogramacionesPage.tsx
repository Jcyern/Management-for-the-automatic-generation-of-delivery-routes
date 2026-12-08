import { useEffect, useState, type FormEvent } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import {
  DataTable,
  type DataTableColumn,
} from '../../../../components/common/DataTable';
import { ApiError } from '../../../../lib/apiClient';
import { useAuth } from '../../../auth/context/AuthContext';
import { rutasService } from '../../../rutas/services/rutasService';
import type { Ruta, RutaPedidoDetalle } from '../../../rutas/types/ruta';
import { reprogramacionesService } from '../../services/reprogramacionesService';
import type { Reprogramacion } from '../../types/reprogramacion';
import './ReprogramacionesPage.css';

interface PedidoReprogramable {
  ruta: Ruta;
  pedido: RutaPedidoDetalle;
}

function esPedidoReprogramable(pedido: RutaPedidoDetalle): boolean {
  const estado = pedido.estado.toLocaleLowerCase('es');
  return estado !== 'entregado' && estado !== 'fallido';
}

function formatearFecha(valor: string): string {
  return new Date(valor).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function estadoSolicitud(
  reprogramacion: Reprogramacion,
): 'Pendiente' | 'Aprobada' | 'Rechazada' {
  if (reprogramacion.resultado === null) return 'Pendiente';
  return reprogramacion.resultado ? 'Aprobada' : 'Rechazada';
}

function claseEstado(
  estado: 'Pendiente' | 'Aprobada' | 'Rechazada',
): string {
  return `reprogramacion-badge reprogramacion-badge--${estado.toLocaleLowerCase(
    'es',
  )}`;
}

/**
 * Page that lets drivers request reschedules and coordinators resolve them.
 */
export function ReprogramacionesPage() {
  const { user } = useAuth();
  const role = user?.role;
  const esRepartidor = role === 'repartidor';
  const puedeResolver = role === 'logistico';

  const [solicitudes, setSolicitudes] = useState<Reprogramacion[]>([]);
  const [pedidosReprogramables, setPedidosReprogramables] = useState<
    PedidoReprogramable[]
  >([]);
  const [selectedPedidoId, setSelectedPedidoId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingPedidos, setIsLoadingPedidos] = useState(esRepartidor);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function cargarSolicitudes() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await reprogramacionesService.getAll();
        if (!cancelled) setSolicitudes(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'No se pudieron cargar las reprogramaciones.',
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void cargarSolicitudes();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!esRepartidor) return;

    let cancelled = false;

    async function cargarPedidos() {
      setIsLoadingPedidos(true);
      setActionError(null);

      try {
        const rutas = await rutasService.getMisRutas();
        const pedidos = rutas.flatMap((ruta) =>
          (ruta.paradas ?? []).flatMap((parada) =>
            parada.pedidoAsociados
              .filter(esPedidoReprogramable)
              .map((pedido) => ({ ruta, pedido })),
          ),
        );
        if (!cancelled) setPedidosReprogramables(pedidos);
      } catch (err) {
        if (!cancelled) {
          setActionError(
            err instanceof ApiError
              ? err.message
              : 'No se pudieron cargar tus pedidos asignados.',
          );
        }
      } finally {
        if (!cancelled) setIsLoadingPedidos(false);
      }
    }

    void cargarPedidos();

    return () => {
      cancelled = true;
    };
  }, [esRepartidor]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setActionError(null);
    setSuccessMessage(null);

    const seleccionado = pedidosReprogramables.find(
      ({ pedido }) => String(pedido.id) === selectedPedidoId,
    );

    if (!seleccionado) {
      setActionError('Seleccione un pedido para solicitar la reprogramación.');
      return;
    }

    setIsSubmitting(true);

    try {
      await reprogramacionesService.create({
        idCoordinador: seleccionado.pedido.idCoordinador,
        idPedido: seleccionado.pedido.id,
      });
      setSelectedPedidoId('');
      setSuccessMessage('Solicitud de reprogramación enviada.');
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo enviar la solicitud.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResolve = async (id: number, resultado: boolean) => {
    setActionError(null);
    setSuccessMessage(null);
    setResolvingId(id);

    try {
      await reprogramacionesService.resolve(id, resultado);
      setSuccessMessage(
        resultado
          ? 'Solicitud aprobada correctamente.'
          : 'Solicitud rechazada correctamente.',
      );
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo resolver la solicitud.',
      );
    } finally {
      setResolvingId(null);
    }
  };

  const columns: DataTableColumn<Reprogramacion>[] = [
    {
      id: 'id',
      header: 'Solicitud',
      accessor: (fila) => fila.id,
      render: (fila) => <span className="cell-id">#{fila.id}</span>,
    },
    {
      id: 'pedido',
      header: 'Pedido',
      accessor: (fila) => fila.pedido.destinatario,
      render: (fila) => (
        <span className="reprogramacion-pedido">
          <strong>{fila.pedido.destinatario}</strong>
          <span>{fila.pedido.direccion}</span>
        </span>
      ),
    },
    {
      id: 'centro',
      header: 'Centro',
      accessor: (fila) => fila.pedido.centro.nombre,
    },
    {
      id: 'repartidor',
      header: 'Repartidor',
      accessor: (fila) => fila.repartidor.nombre,
    },
    {
      id: 'coordinador',
      header: 'Coordinador',
      accessor: (fila) => fila.coordinador.nombre,
    },
    {
      id: 'fechaSolicitada',
      header: 'Solicitada',
      accessor: (fila) => new Date(fila.fechaSolicitada),
      sortType: 'date',
      render: (fila) => formatearFecha(fila.fechaSolicitada),
    },
    {
      id: 'estado',
      header: 'Estado',
      accessor: (fila) => estadoSolicitud(fila),
      render: (fila) => (
        <span className={claseEstado(estadoSolicitud(fila))}>
          {estadoSolicitud(fila)}
        </span>
      ),
    },
    {
      id: 'fechaResultado',
      header: 'Resuelta',
      accessor: (fila) =>
        fila.fechaResultado ? new Date(fila.fechaResultado) : null,
      sortType: 'date',
      render: (fila) =>
        fila.fechaResultado ? formatearFecha(fila.fechaResultado) : '—',
    },
    {
      id: 'acciones',
      header: 'Acciones',
      accessor: (fila) => fila.id,
      sortable: false,
      render: (fila) =>
        puedeResolver && fila.resultado === null ? (
          <div className="reprogramacion-actions">
            <button
              type="button"
              className="reprogramacion-action reprogramacion-action--approve"
              aria-label={`Aprobar reprogramación ${fila.id}`}
              onClick={() => handleResolve(fila.id, true)}
              disabled={resolvingId === fila.id}
            >
              <Check size={14} />
              Aprobar
            </button>
            <button
              type="button"
              className="reprogramacion-action reprogramacion-action--reject"
              aria-label={`Rechazar reprogramación ${fila.id}`}
              onClick={() => handleResolve(fila.id, false)}
              disabled={resolvingId === fila.id}
            >
              <X size={14} />
              Rechazar
            </button>
          </div>
        ) : (
          <span className="reprogramacion-muted">Sin acciones</span>
        ),
    },
  ];

  return (
    <div className="reprogramaciones-page">
      <header className="reprogramaciones-header">
        <div>
          <h1 className="page-title">Reprogramaciones</h1>
          <p className="page-subtitle">
            {esRepartidor
              ? 'Solicita un nuevo intento de entrega para un pedido asignado.'
              : 'Atiende las solicitudes de reprogramación de tus repartidores.'}
          </p>
        </div>
        <span className="reprogramaciones-count">
          {solicitudes.length}{' '}
          {solicitudes.length === 1 ? 'solicitud' : 'solicitudes'}
        </span>
      </header>

      {actionError && <div className="alert-error">{actionError}</div>}
      {successMessage && (
        <div className="reprogramaciones-success">{successMessage}</div>
      )}

      {esRepartidor && (
        <section className="reprogramaciones-form-card">
          <div className="reprogramaciones-form-head">
            <RefreshCw size={18} />
            <h2>Nueva solicitud</h2>
          </div>
          <p className="page-subtitle">
            Elige un pedido de tus rutas asignadas que aún no haya sido
            entregado ni marcado como fallido.
          </p>

          <form onSubmit={handleCreate} noValidate>
            <div className="form-group">
              <label htmlFor="pedido-reprogramacion">Pedido</label>
              <select
                id="pedido-reprogramacion"
                value={selectedPedidoId}
                onChange={(event) => {
                  setSelectedPedidoId(event.target.value);
                  setActionError(null);
                  setSuccessMessage(null);
                }}
                disabled={isSubmitting || isLoadingPedidos}
                required
              >
                <option value="">
                  {isLoadingPedidos
                    ? 'Cargando pedidos asignados...'
                    : pedidosReprogramables.length === 0
                      ? 'No hay pedidos disponibles'
                      : 'Seleccione un pedido'}
                </option>
                {pedidosReprogramables.map(({ ruta, pedido }) => (
                  <option key={`${ruta.id}-${pedido.id}`} value={pedido.id}>
                    Ruta #{ruta.id} · {pedido.destinatario} · {pedido.direccion}
                  </option>
                ))}
              </select>
            </div>

            <button
              className="btn-primary"
              type="submit"
              disabled={
                isSubmitting ||
                isLoadingPedidos ||
                selectedPedidoId === '' ||
                pedidosReprogramables.length === 0
              }
            >
              <RefreshCw size={16} />
              {isSubmitting ? 'Enviando...' : 'Enviar solicitud'}
            </button>
          </form>
        </section>
      )}

      <section className="reprogramaciones-list">
        <div className="reprogramaciones-list-head">
          <h2>Solicitudes</h2>
        </div>

        {isLoading ? (
          <div className="page-loading">Cargando solicitudes...</div>
        ) : error ? (
          <div className="alert-error">{error}</div>
        ) : (
          <DataTable
            columns={columns}
            data={solicitudes}
            getRowId={(fila) => fila.id}
            emptyMessage="No hay solicitudes de reprogramación."
            ariaLabel="Solicitudes de reprogramación"
          />
        )}
      </section>
    </div>
  );
}
