import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  DataTable,
  type DataTableColumn,
} from '../../../../components/common/DataTable';
import { ApiError } from '../../../../lib/apiClient';
import { useAuth } from '../../../auth/context/AuthContext';
import { reprogramacionesService } from '../../services/reprogramacionesService';
import type { Reprogramacion } from '../../types/reprogramacion';
import './ReprogramacionesPage.css';

type EstadoGrupo = 'Pendiente' | 'Aprobada' | 'Rechazada';

interface GrupoReprogramacion {
  clave: string;
  idParada: number | null;
  idSolicitud: number;
  solicitudes: Reprogramacion[];
  estado: EstadoGrupo;
  fechaSolicitada: string;
  fechaResultado: string | null;
  fechaReprogramada: string | null;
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

function claseEstado(estado: EstadoGrupo): string {
  return `reprogramacion-badge reprogramacion-badge--${estado.toLocaleLowerCase(
    'es',
  )}`;
}

/**
 * Formats a date for a `datetime-local` input using the local timezone.
 *
 * @param fecha Date to format.
 * @returns `YYYY-MM-DDTHH:mm` string.
 */
function aDateTimeLocal(fecha: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(
    fecha.getDate(),
  )}T${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`;
}

function esFechaFutura(valor: string): boolean {
  return valor !== '' && new Date(valor).getTime() > Date.now();
}

/**
 * Groups requests that share a stop so the coordinator resolves the whole stop
 * with a single decision.
 *
 * @param solicitudes Requests visible to the current user.
 * @returns One entry per stop (or per request for legacy rows).
 */
function agruparSolicitudes(
  solicitudes: Reprogramacion[],
): GrupoReprogramacion[] {
  const grupos = new Map<string, Reprogramacion[]>();

  for (const solicitud of solicitudes) {
    const clave =
      solicitud.idParada !== null
        ? `parada-${solicitud.idParada}`
        : `solicitud-${solicitud.id}`;
    const actuales = grupos.get(clave) ?? [];
    actuales.push(solicitud);
    grupos.set(clave, actuales);
  }

  return [...grupos.entries()]
    .map(([clave, items]) => {
      const pendiente = items.find((item) => item.resultado === null);
      const referencia = pendiente ?? items[0]!;
      const estado: EstadoGrupo = items.some(
        (item) => item.resultado === null,
      )
        ? 'Pendiente'
        : items.every((item) => item.resultado === true)
          ? 'Aprobada'
          : 'Rechazada';

      return {
        clave,
        idParada: referencia.idParada,
        idSolicitud: referencia.id,
        solicitudes: items,
        estado,
        fechaSolicitada: items.reduce(
          (min, item) =>
            item.fechaSolicitada < min ? item.fechaSolicitada : min,
          items[0]!.fechaSolicitada,
        ),
        fechaResultado: items.reduce<string | null>((max, item) => {
          if (!item.fechaResultado) return max;
          return !max || item.fechaResultado > max
            ? item.fechaResultado
            : max;
        }, null),
        fechaReprogramada:
          items.find((item) => item.fechaReprogramada)?.fechaReprogramada ??
          null,
      };
    })
    .sort((a, b) => (a.fechaSolicitada < b.fechaSolicitada ? 1 : -1));
}

/**
 * Inbox of delivery reschedule requests.
 *
 * Drivers only track the stops they requested from the route execution modal.
 * The coordinator that created the route resolves them and, on approval, sets
 * the new estimated date; the stop orders then return to the available pool.
 */
export function ReprogramacionesPage() {
  const { user } = useAuth();
  const role = user?.role;
  const esRepartidor = role === 'repartidor';
  const esAdmin = role === 'admin';
  const puedeResolver = role === 'logistico';

  const [solicitudes, setSolicitudes] = useState<Reprogramacion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvingClave, setResolvingClave] = useState<string | null>(null);
  const [fechas, setFechas] = useState<Record<string, string>>({});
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

  const handleResolve = async (
    grupo: GrupoReprogramacion,
    resultado: boolean,
  ) => {
    if (resolvingClave !== null) return;

    setActionError(null);
    setSuccessMessage(null);

    const valorFecha = fechas[grupo.clave] ?? '';

    if (resultado && !esFechaFutura(valorFecha)) {
      setActionError(
        'Seleccione una fecha futura para aprobar la reprogramación.',
      );
      return;
    }

    setResolvingClave(grupo.clave);

    try {
      const fecha = resultado
        ? new Date(valorFecha).toISOString()
        : undefined;

      await reprogramacionesService.resolve(
        grupo.idSolicitud,
        resultado,
        fecha,
      );
      setSuccessMessage(
        resultado
          ? 'Parada reprogramada: los pedidos vuelven a estar disponibles.'
          : 'Solicitud rechazada: la parada queda como fallida.',
      );
      setFechas((prev) => ({ ...prev, [grupo.clave]: '' }));
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo resolver la solicitud.',
      );
    } finally {
      setResolvingClave(null);
    }
  };

  const grupos = agruparSolicitudes(solicitudes);

  const columns: DataTableColumn<GrupoReprogramacion>[] = [
    {
      id: 'parada',
      header: 'Parada',
      accessor: (grupo) =>
        grupo.idParada !== null ? grupo.idParada : grupo.idSolicitud,
      render: (grupo) =>
        grupo.idParada !== null ? (
          <span className="cell-id">Parada #{grupo.idParada}</span>
        ) : (
          <span className="cell-id">Solicitud #{grupo.idSolicitud}</span>
        ),
    },
    {
      id: 'pedidos',
      header: 'Pedidos',
      accessor: (grupo) =>
        grupo.solicitudes
          .map((solicitud) => solicitud.pedido.destinatario)
          .join(', '),
      render: (grupo) => (
        <span className="reprogramacion-pedido">
          {grupo.solicitudes.map((solicitud) => (
            <span key={solicitud.id} className="reprogramacion-pedido-item">
              <strong>
                {solicitud.pedido.destinatario}
                {grupo.solicitudes.length > 1 ? ' · #' + solicitud.pedido.id : ''}
              </strong>
              <span>{solicitud.pedido.direccion}</span>
            </span>
          ))}
        </span>
      ),
    },
    {
      id: 'centro',
      header: 'Centro',
      accessor: (grupo) => grupo.solicitudes[0]!.pedido.centro.nombre,
    },
    {
      id: 'repartidor',
      header: 'Repartidor',
      accessor: (grupo) => grupo.solicitudes[0]!.repartidor.nombre,
    },
    {
      id: 'coordinador',
      header: 'Coordinador',
      accessor: (grupo) => grupo.solicitudes[0]!.coordinador.nombre,
    },
    {
      id: 'fechaSolicitada',
      header: 'Solicitada',
      accessor: (grupo) => new Date(grupo.fechaSolicitada),
      sortType: 'date',
      render: (grupo) => formatearFecha(grupo.fechaSolicitada),
    },
    {
      id: 'estado',
      header: 'Estado',
      accessor: (grupo) => grupo.estado,
      render: (grupo) => (
        <span className={claseEstado(grupo.estado)}>{grupo.estado}</span>
      ),
    },
    {
      id: 'fechaReprogramada',
      header: 'Nueva fecha',
      accessor: (grupo) =>
        grupo.fechaReprogramada
          ? new Date(grupo.fechaReprogramada)
          : null,
      sortType: 'date',
      render: (grupo) =>
        grupo.fechaReprogramada
          ? formatearFecha(grupo.fechaReprogramada)
          : '—',
    },
    {
      id: 'fechaResultado',
      header: 'Resuelta',
      accessor: (grupo) =>
        grupo.fechaResultado ? new Date(grupo.fechaResultado) : null,
      sortType: 'date',
      render: (grupo) =>
        grupo.fechaResultado ? formatearFecha(grupo.fechaResultado) : '—',
    },
    {
      id: 'acciones',
      header: 'Acciones',
      accessor: (grupo) => grupo.idSolicitud,
      sortable: false,
      render: (grupo) => {
        if (!puedeResolver || grupo.estado !== 'Pendiente') {
          return <span className="reprogramacion-muted">Sin acciones</span>;
        }

        const fecha = fechas[grupo.clave] ?? '';
        const deshabilitado = resolvingClave === grupo.clave;
        const etiqueta =
          grupo.idParada !== null
            ? `la parada ${grupo.idParada}`
            : `la solicitud ${grupo.idSolicitud}`;

        return (
          <div className="reprogramacion-actions">
            <input
              type="datetime-local"
              className="reprogramacion-fecha-input"
              aria-label={`Fecha reprogramada para ${etiqueta}`}
              min={aDateTimeLocal(new Date())}
              value={fecha}
              onChange={(event) => {
                setFechas((prev) => ({
                  ...prev,
                  [grupo.clave]: event.target.value,
                }));
                setActionError(null);
              }}
              disabled={deshabilitado}
            />
            <button
              type="button"
              className="reprogramacion-action reprogramacion-action--approve"
              aria-label={`Aprobar reprogramación ${grupo.idSolicitud}`}
              onClick={() => void handleResolve(grupo, true)}
              disabled={deshabilitado || !esFechaFutura(fecha)}
            >
              <Check size={14} />
              Aprobar
            </button>
            <button
              type="button"
              className="reprogramacion-action reprogramacion-action--reject"
              aria-label={`Rechazar reprogramación ${grupo.idSolicitud}`}
              onClick={() => void handleResolve(grupo, false)}
              disabled={deshabilitado}
            >
              <X size={14} />
              Rechazar
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="reprogramaciones-page">
      <header className="reprogramaciones-header">
        <div>
          <h1 className="page-title">Reprogramaciones</h1>
          <p className="page-subtitle">
            {esRepartidor
              ? 'Consulta el estado de las reprogramaciones que solicitaste desde la ejecución de tus rutas.'
              : esAdmin
                ? 'Consulta las solicitudes de reprogramación de la operación.'
                : 'Atiende las solicitudes de reprogramación de tus repartidores.'}
          </p>
        </div>
        <span className="reprogramaciones-count">
          {grupos.length} {grupos.length === 1 ? 'solicitud' : 'solicitudes'}
        </span>
      </header>

      {actionError && <div className="alert-error">{actionError}</div>}
      {successMessage && (
        <div className="reprogramaciones-success">{successMessage}</div>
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
            data={grupos}
            getRowId={(grupo) => grupo.clave}
            emptyMessage={
              esRepartidor
                ? 'No has solicitado reprogramaciones.'
                : 'No hay solicitudes de reprogramación.'
            }
            ariaLabel="Solicitudes de reprogramación"
          />
        )}
      </section>
    </div>
  );
}
