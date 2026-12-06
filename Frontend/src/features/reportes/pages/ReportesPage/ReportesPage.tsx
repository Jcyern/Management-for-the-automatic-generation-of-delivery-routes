import { useEffect, useState } from 'react';
import { BarChart3, GitCompareArrows } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewToggle } from '../../../../components/common/ViewToggle';
import { ApiError } from '../../../../lib/apiClient';
import {
  PedidosMasGestionadosChart,
  RendimientoRepartidoresChart,
  RutasPorCentroChart,
  RutasValidadasChart,
} from '../../components/ReportCharts';
import { ReportesFiltersBar } from '../../components/ReportesFiltersBar';
import { reportesService } from '../../services/reportesService';
import type {
  PedidoMasGestionadoReporte,
  RendimientoRepartidorReporte,
  ReporteFilters,
  RutaPorCentroReporte,
  RutaValidadaReporte,
} from '../../types/reporte';
import '../../../pedidos/components/PedidosTable.css';
import './ReportesPage.css';

type ReporteTab =
  | 'rutas-centro'
  | 'pedidos'
  | 'validadas'
  | 'rendimiento';

type ViewMode = 'table' | 'chart';

const VIEW_OPTIONS = [
  { value: 'table', label: 'Vista de tabla' },
  { value: 'chart', label: 'Vista de gráfico' },
] as const;

type ReporteData =
  | { tipo: 'rutas-centro'; filas: RutaPorCentroReporte[] }
  | { tipo: 'pedidos'; filas: PedidoMasGestionadoReporte[] }
  | { tipo: 'validadas'; filas: RutaValidadaReporte[] }
  | { tipo: 'rendimiento'; filas: RendimientoRepartidorReporte[] };

const TABS: Array<{ key: ReporteTab; label: string }> = [
  { key: 'rutas-centro', label: 'Rutas por centro' },
  { key: 'pedidos', label: 'Pedidos más gestionados' },
  { key: 'validadas', label: 'Rutas validadas' },
  { key: 'rendimiento', label: 'Rendimiento de repartidores' },
];

const ESTADO_RUTA_LABELS: Record<string, string> = {
  Pendiente: 'Pendiente',
  En_Curso: 'En curso',
  Terminada: 'Terminada',
};

function formatearFechaHora(valor: string): string {
  return new Date(valor).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function claseTasa(tasa: number): string {
  if (tasa >= 90) return 'reporte-rate--good';
  if (tasa >= 70) return 'reporte-rate--warn';
  return 'reporte-rate--bad';
}

/**
 * Page that displays the four operational reports with shared filters.
 */
export function ReportesPage() {
  const [activeTab, setActiveTab] = useState<ReporteTab>('rutas-centro');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [filters, setFilters] = useState<ReporteFilters>({});
  const [data, setData] = useState<ReporteData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        let result: ReporteData;

        switch (activeTab) {
          case 'rutas-centro':
            result = {
              tipo: 'rutas-centro',
              filas: await reportesService.getRutasPorCentro(filters),
            };
            break;
          case 'pedidos':
            result = {
              tipo: 'pedidos',
              filas:
                await reportesService.getPedidosMasGestionados(filters),
            };
            break;
          case 'validadas':
            result = {
              tipo: 'validadas',
              filas: await reportesService.getRutasValidadas(filters),
            };
            break;
          case 'rendimiento':
            result = {
              tipo: 'rendimiento',
              filas:
                await reportesService.getRendimientoRepartidores(filters),
            };
            break;
        }

        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'No se pudieron cargar los reportes',
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [activeTab, filters]);

  const renderTabla = () => {
    if (!data) return null;

    if (data.filas.length === 0) {
      return (
        <div className="table-empty">
          No hay datos que coincidan con los filtros aplicados.
        </div>
      );
    }

    if (data.tipo === 'rutas-centro') {
      return (
        <div className="table-wrapper">
          <table className="pedidos-table">
            <thead>
              <tr>
                <th>Ruta</th>
                <th>Centro</th>
                <th>Creador</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Pedidos</th>
                <th>Distribución</th>
                <th>Zonas</th>
              </tr>
            </thead>
            <tbody>
              {data.filas.map((fila) => (
                <tr key={fila.idRuta}>
                  <td className="cell-id">#{fila.idRuta}</td>
                  <td className="cell-centro">{fila.centro}</td>
                  <td>{fila.creador}</td>
                  <td className="cell-fecha">
                    {formatearFechaHora(fila.fecha)}
                  </td>
                  <td>
                    <span className="badge badge--estado-pendiente">
                      {ESTADO_RUTA_LABELS[fila.estado] ?? fila.estado}
                    </span>
                  </td>
                  <td>{fila.cantidadPedidos}</td>
                  <td>
                    {fila.proporcionPedidosTipoEntrega}%
                  </td>
                  <td>{fila.zonas.join(', ') || 'Sin zonas'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (data.tipo === 'pedidos') {
      return (
        <div className="table-wrapper">
          <table className="pedidos-table">
            <thead>
              <tr>
                <th>Zona</th>
                <th>Prioridad</th>
                <th>Pedidos gestionados</th>
              </tr>
            </thead>
            <tbody>
              {data.filas.map((fila) => (
                <tr key={`${fila.zona}-${fila.prioridad}`}>
                  <td className="cell-centro">{fila.zona}</td>
                  <td>
                    <span className={`badge badge--${fila.prioridad}`}>
                      {fila.prioridad}
                    </span>
                  </td>
                  <td>{fila.cantidad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (data.tipo === 'validadas') {
      return (
        <div className="table-wrapper">
          <table className="pedidos-table">
            <thead>
              <tr>
                <th>Ruta</th>
                <th>Centro</th>
                <th>Revisor</th>
                <th>Fecha</th>
                <th>Resultado</th>
                <th>Observaciones</th>
                <th>Pedidos</th>
              </tr>
            </thead>
            <tbody>
              {data.filas.map((fila) => (
                <tr key={fila.idRuta}>
                  <td className="cell-id">#{fila.idRuta}</td>
                  <td className="cell-centro">{fila.centro}</td>
                  <td>{fila.revisor}</td>
                  <td className="cell-fecha">
                    {formatearFechaHora(fila.fecha)}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        fila.aprobada
                          ? 'badge--estado-entregado'
                          : 'badge--estado-fallido'
                      }`}
                    >
                      {fila.aprobada ? 'Aprobada' : 'Rechazada'}
                    </span>
                  </td>
                  <td>{fila.observaciones || 'Sin observaciones'}</td>
                  <td>{fila.cantidadPedidos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    return (
      <div className="table-wrapper">
        <table className="pedidos-table">
          <thead>
            <tr>
              <th>Repartidor</th>
              <th>Rutas asignadas</th>
              <th>Paradas asignadas</th>
              <th>Paradas en tiempo</th>
              <th>Tasa a tiempo</th>
            </tr>
          </thead>
          <tbody>
            {data.filas.map((fila) => (
              <tr key={fila.idRepartidor}>
                <td className="cell-destinatario">{fila.repartidor}</td>
                <td>{fila.rutasAsignadas}</td>
                <td>{fila.paradasAsignadas}</td>
                <td>{fila.paradasEnTiempo}</td>
                <td>
                  <span
                    className={`reporte-rate ${claseTasa(
                      fila.tasaATiempo,
                    )}`}
                  >
                    {fila.tasaATiempo.toFixed(2)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderGraficos = () => {
    if (!data) {
      return <div className="page-loading">Cargando reporte...</div>;
    }

    if (data.filas.length === 0) {
      return (
        <div className="table-empty">
          No hay datos que coincidan con los filtros aplicados.
        </div>
      );
    }

    if (data.tipo === 'rutas-centro') {
      return (
        <RutasPorCentroChart
          data={data.filas}
          isLoading={isLoading}
        />
      );
    }

    if (data.tipo === 'pedidos') {
      return (
        <PedidosMasGestionadosChart
          data={data.filas}
          isLoading={isLoading}
        />
      );
    }

    if (data.tipo === 'validadas') {
      return (
        <RutasValidadasChart
          data={data.filas}
          isLoading={isLoading}
        />
      );
    }

    return (
      <RendimientoRepartidoresChart
        data={data.filas}
        isLoading={isLoading}
      />
    );
  };

  return (
    <div className="reportes-page">
      <header className="reportes-header">
        <div>
          <h1 className="page-title">
            <BarChart3 size={24} />
            <span>Reportes operacionales</span>
          </h1>
          <p className="page-subtitle">
            Consulta rutas, pedidos y desempeño de repartidores.
          </p>
        </div>
      </header>

      <ReportesFiltersBar filters={filters} onChange={setFilters} />

      <div className="reportes-tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`reportes-tab ${
              activeTab === tab.key ? 'reportes-tab--active' : ''
            }`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="reportes-toolbar">
        <Link
          className="btn-secondary"
          to="/dashboard/reportes/comparativa"
        >
          <GitCompareArrows size={16} />
          Comparar centros
        </Link>
        <ViewToggle
          value={viewMode}
          options={VIEW_OPTIONS}
          ariaLabel="Cambiar la visualización del reporte"
          onChange={setViewMode}
        />
      </div>

      {error && <div className="alert-error">{error}</div>}

      {!error &&
        (viewMode === 'table' ? (
          isLoading ? (
            <div className="page-loading">Cargando reporte...</div>
          ) : (
            renderTabla()
          )
        ) : (
          renderGraficos()
        ))}
    </div>
  );
}
