import { useEffect, useState } from 'react';
import { BarChart3, Download, GitCompareArrows } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DataTable,
  type DataTableColumn,
} from '../../../../components/common/DataTable';
import { ViewToggle } from '../../../../components/common/ViewToggle';
import { ApiError } from '../../../../lib/apiClient';
import { exportToPdf } from '../../../../utils/pdfExport';
import {
  ComparacionReprogramadoresChart,
  PedidosPorTipoUrgenciaCharts,
  RendimientoRepartidoresChart,
  RutasPorCentroChart,
  RutasValidadasChart,
  TopIncumplimientoChart,
} from '../../components/ReportCharts';
import { ReportesFiltersBar } from '../../components/ReportesFiltersBar';
import { reportesService } from '../../services/reportesService';
import { filtrarSinClasificar } from '../../utils/fechasReporte';
import type {
  ComparacionReprogramadorReporte,
  DistribucionReporte,
  PedidosPorTipoUrgenciaReporte,
  RendimientoRepartidorReporte,
  ReporteFilters,
  RutaPorCentroReporte,
  RutaValidadaReporte,
  TopIncumplimientoReporte,
} from '../../types/reporte';
import '../../../pedidos/components/PedidosTable.css';
import './ReportesPage.css';

type ReporteTab =
  | 'rutas-centro'
  | 'pedidos'
  | 'incumplimiento'
  | 'reprogramadores'
  | 'validadas'
  | 'rendimiento';

type ViewMode = 'table' | 'chart';

const VIEW_OPTIONS = [
  { value: 'table', label: 'Vista de tabla' },
  { value: 'chart', label: 'Vista de gráfico' },
] as const;

type ReporteData =
  | { tipo: 'rutas-centro'; filas: RutaPorCentroReporte[] }
  | { tipo: 'pedidos'; reporte: PedidosPorTipoUrgenciaReporte }
  | { tipo: 'incumplimiento'; filas: TopIncumplimientoReporte[] }
  | {
      tipo: 'reprogramadores';
      filas: ComparacionReprogramadorReporte[];
    }
  | { tipo: 'validadas'; filas: RutaValidadaReporte[] }
  | { tipo: 'rendimiento'; filas: RendimientoRepartidorReporte[] };

interface AllReportsData {
  rutasCentro: RutaPorCentroReporte[];
  pedidos: PedidosPorTipoUrgenciaReporte;
  incumplimiento: TopIncumplimientoReporte[];
  reprogramadores: ComparacionReprogramadorReporte[];
  validadas: RutaValidadaReporte[];
  rendimiento: RendimientoRepartidorReporte[];
}

const TABS: Array<{ key: ReporteTab; label: string }> = [
  { key: 'rutas-centro', label: 'Rutas por centro' },
  { key: 'pedidos', label: 'Tipos y urgencia' },
  { key: 'incumplimiento', label: 'Top incumplimiento' },
  { key: 'reprogramadores', label: 'Comparación de reprogramadores' },
  { key: 'validadas', label: 'Rutas validadas' },
  { key: 'rendimiento', label: 'Rendimiento de repartidores' },
];

const ESTADO_RUTA_LABELS: Record<string, string> = {
  Pendiente: 'Pendiente',
  En_Curso: 'En curso',
  Terminada: 'Terminada',
};

const RUTAS_CENTRO_COLUMNS: DataTableColumn<RutaPorCentroReporte>[] = [
  {
    id: 'idRuta',
    header: 'Ruta',
    accessor: (fila) => fila.idRuta,
    render: (fila) => <span className="cell-id">#{fila.idRuta}</span>,
  },
  {
    id: 'centro',
    header: 'Centro',
    accessor: (fila) => fila.centro,
    render: (fila) => <span className="cell-centro">{fila.centro}</span>,
  },
  {
    id: 'creador',
    header: 'Creador',
    accessor: (fila) => fila.creador,
  },
  {
    id: 'fecha',
    header: 'Fecha',
    accessor: (fila) => new Date(fila.fecha),
    sortType: 'date',
    render: (fila) => (
      <span className="cell-fecha">{formatearFechaHora(fila.fecha)}</span>
    ),
  },
  {
    id: 'estado',
    header: 'Estado',
    accessor: (fila) => fila.estado,
    render: (fila) => (
      <span className="badge badge--estado-pendiente">
        {ESTADO_RUTA_LABELS[fila.estado] ?? fila.estado}
      </span>
    ),
  },
  {
    id: 'pedidos',
    header: 'Pedidos',
    accessor: (fila) => fila.cantidadPedidos,
  },
  {
    id: 'distribucion',
    header: 'Distribución',
    accessor: (fila) => fila.proporcionPedidosTipoEntrega,
    render: (fila) => `${fila.proporcionPedidosTipoEntrega}%`,
  },
  {
    id: 'zonas',
    header: 'Zonas',
    accessor: (fila) => fila.zonas.join(', '),
    render: (fila) => fila.zonas.join(', ') || 'Sin zonas',
  },
];

const TIPO_COLUMNS: DataTableColumn<DistribucionReporte>[] = [
  {
    id: 'tipo',
    header: 'Tipo de entrega',
    accessor: (fila) => fila.etiqueta,
    render: (fila) => <span className="cell-destinatario">{fila.etiqueta}</span>,
  },
  {
    id: 'cantidad',
    header: 'Pedidos',
    accessor: (fila) => fila.cantidad,
  },
  {
    id: 'porcentaje',
    header: 'Porcentaje',
    accessor: (fila) => fila.porcentaje,
    render: (fila) => `${fila.porcentaje.toFixed(2)}%`,
  },
];

const PRIORIDAD_COLUMNS: DataTableColumn<DistribucionReporte>[] = [
  {
    id: 'prioridad',
    header: 'Urgencia',
    accessor: (fila) => fila.etiqueta,
    render: (fila) => <span className="cell-destinatario">{fila.etiqueta}</span>,
  },
  {
    id: 'cantidad',
    header: 'Pedidos',
    accessor: (fila) => fila.cantidad,
  },
  {
    id: 'porcentaje',
    header: 'Porcentaje',
    accessor: (fila) => fila.porcentaje,
    render: (fila) => `${fila.porcentaje.toFixed(2)}%`,
  },
];

const INCUMPLIMIENTO_COLUMNS: DataTableColumn<TopIncumplimientoReporte>[] =
  [
    {
      id: 'pedido',
      header: 'Pedido',
      accessor: (fila) => fila.idPedido,
      render: (fila) => (
        <span className="cell-id">#{fila.idPedido}</span>
      ),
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
      id: 'centro',
      header: 'Centro',
      accessor: (fila) => fila.centro,
    },
    {
      id: 'coordinador',
      header: 'Coordinador',
      accessor: (fila) => fila.coordinador,
    },
    {
      id: 'zona',
      header: 'Zona',
      accessor: (fila) => fila.zona,
    },
    {
      id: 'prioridad',
      header: 'Prioridad',
      accessor: (fila) => fila.prioridad,
      render: (fila) => (
        <span className={`badge badge--${fila.prioridad}`}>
          {fila.prioridad}
        </span>
      ),
    },
    {
      id: 'fallos',
      header: 'Fallos',
      accessor: (fila) => fila.entregasFallidas,
    },
    {
      id: 'reprogramaciones',
      header: 'Reprogramaciones',
      accessor: (fila) => fila.reprogramaciones,
    },
    {
      id: 'intentos',
      header: 'Intentos',
      accessor: (fila) => fila.reprogramaciones + 1,
    },
    {
      id: 'tasa',
      header: 'Tasa de incumplimiento',
      accessor: (fila) => fila.tasaIncumplimiento,
      render: (fila) => (
        <span
          className={`reporte-rate ${claseTasa(
            fila.tasaIncumplimiento,
          )}`}
        >
          {fila.tasaIncumplimiento.toFixed(2)}%
        </span>
      ),
    },
  ];

const REPROGRAMADORES_COLUMNS: DataTableColumn<ComparacionReprogramadorReporte>[] =
  [
    {
      id: 'repartidor',
      header: 'Repartidor',
      accessor: (fila) => fila.repartidor,
      render: (fila) => (
        <span className="cell-destinatario">{fila.repartidor}</span>
      ),
    },
    {
      id: 'flota',
      header: 'Flota',
      accessor: (fila) => fila.flota,
    },
    {
      id: 'reprogramaciones',
      header: 'Reprogramaciones',
      accessor: (fila) => fila.reprogramaciones,
    },
    {
      id: 'rutas',
      header: 'Rutas',
      accessor: (fila) => fila.rutasAsignadas,
    },
    {
      id: 'paradas',
      header: 'Paradas',
      accessor: (fila) => fila.paradasAsignadas,
    },
    {
      id: 'tasa',
      header: 'Tasa a tiempo',
      accessor: (fila) => fila.tasaATiempo,
      render: (fila) => (
        <span className={`reporte-rate ${claseTasa(fila.tasaATiempo)}`}>
          {fila.tasaATiempo.toFixed(2)}%
        </span>
      ),
    },
    {
      id: 'promedio',
      header: 'Promedio de flota',
      accessor: (fila) => fila.promedioFlota,
      render: (fila) => `${fila.promedioFlota.toFixed(2)}%`,
    },
    {
      id: 'diferencia',
      header: 'Diferencia',
      accessor: (fila) => fila.diferencia,
      render: (fila) => (
        <span
          className={
            fila.diferencia >= 0 ? 'reporte-diff--good' : 'reporte-diff--bad'
          }
        >
          {fila.diferencia > 0 ? '+' : ''}
          {fila.diferencia.toFixed(2)}%
        </span>
      ),
    },
  ];

const VALIDADAS_COLUMNS: DataTableColumn<RutaValidadaReporte>[] = [
  {
    id: 'idRuta',
    header: 'Ruta',
    accessor: (fila) => fila.idRuta,
    render: (fila) => <span className="cell-id">#{fila.idRuta}</span>,
  },
  {
    id: 'centro',
    header: 'Centro',
    accessor: (fila) => fila.centro,
    render: (fila) => <span className="cell-centro">{fila.centro}</span>,
  },
  {
    id: 'revisor',
    header: 'Revisor',
    accessor: (fila) => fila.revisor,
  },
  {
    id: 'fecha',
    header: 'Fecha',
    accessor: (fila) => new Date(fila.fecha),
    sortType: 'date',
    render: (fila) => (
      <span className="cell-fecha">{formatearFechaHora(fila.fecha)}</span>
    ),
  },
  {
    id: 'resultado',
    header: 'Resultado',
    accessor: (fila) => (fila.aprobada ? 'Aprobada' : 'Rechazada'),
    render: (fila) => (
      <span
        className={`badge ${
          fila.aprobada
            ? 'badge--estado-entregado'
            : 'badge--estado-fallido'
        }`}
      >
        {fila.aprobada ? 'Aprobada' : 'Rechazada'}
      </span>
    ),
  },
  {
    id: 'observaciones',
    header: 'Observaciones',
    accessor: (fila) => fila.observaciones ?? '',
    render: (fila) => fila.observaciones || 'Sin observaciones',
  },
  {
    id: 'pedidos',
    header: 'Pedidos',
    accessor: (fila) => fila.cantidadPedidos,
  },
];

const RENDIMIENTO_COLUMNS: DataTableColumn<RendimientoRepartidorReporte>[] = [
  {
    id: 'repartidor',
    header: 'Repartidor',
    accessor: (fila) => fila.repartidor,
    render: (fila) => (
      <span className="cell-destinatario">{fila.repartidor}</span>
    ),
  },
  {
    id: 'rutasAsignadas',
    header: 'Rutas asignadas',
    accessor: (fila) => fila.rutasAsignadas,
  },
  {
    id: 'paradasAsignadas',
    header: 'Paradas asignadas',
    accessor: (fila) => fila.paradasAsignadas,
  },
  {
    id: 'paradasEnTiempo',
    header: 'Paradas en tiempo',
    accessor: (fila) => fila.paradasEnTiempo,
  },
  {
    id: 'tasaATiempo',
    header: 'Tasa a tiempo',
    accessor: (fila) => fila.tasaATiempo,
    render: (fila) => (
      <span className={`reporte-rate ${claseTasa(fila.tasaATiempo)}`}>
        {fila.tasaATiempo.toFixed(2)}%
      </span>
    ),
  },
];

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

function fechaArchivo(): string {
  return new Date().toISOString().slice(0, 10);
}

function resumenFiltros(filters: ReporteFilters): string {
  const partes: string[] = [];

  partes.push(
    filters.idCentro
      ? `Centro #${filters.idCentro}`
      : 'Todos los centros',
  );
  partes.push(
    filters.prioridad
      ? `Prioridad ${filters.prioridad}`
      : 'Todas las prioridades',
  );
  if (filters.fechaDesde) partes.push(`Desde ${filters.fechaDesde}`);
  if (filters.fechaHasta) partes.push(`Hasta ${filters.fechaHasta}`);

  return partes.join(' · ');
}

async function cargarTodosLosReportes(
  filters: ReporteFilters,
): Promise<AllReportsData> {
  const [
    rutasCentro,
    pedidos,
    incumplimiento,
    reprogramadores,
    validadas,
    rendimiento,
  ] = await Promise.all([
    reportesService.getRutasPorCentro(filters),
    reportesService.getPedidosPorTipoUrgencia(filters),
    reportesService.getTopIncumplimiento(filters),
    reportesService.getComparacionReprogramadores(filters),
    reportesService.getRutasValidadas(filters),
    reportesService.getRendimientoRepartidores(filters),
  ]);

  return {
    rutasCentro,
    pedidos,
    incumplimiento,
    reprogramadores,
    validadas,
    rendimiento,
  };
}

function esperarRenderizadoPdf(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 120);
      });
    });
  });
}

/**
 * Page that displays the six operational reports with shared filters,
 * sortable tables, charts and PDF export.
 */
export function ReportesPage() {
  const [activeTab, setActiveTab] = useState<ReporteTab>('rutas-centro');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [filters, setFilters] = useState<ReporteFilters>({});
  const [data, setData] = useState<ReporteData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportAllData, setExportAllData] =
    useState<AllReportsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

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
              reporte: await reportesService.getPedidosPorTipoUrgencia({
                idCentro: filters.idCentro,
                fechaDesde: filters.fechaDesde,
                fechaHasta: filters.fechaHasta,
              }),
            };
            break;
          case 'incumplimiento':
            result = {
              tipo: 'incumplimiento',
              filas: await reportesService.getTopIncumplimiento(filters),
            };
            break;
          case 'reprogramadores':
            result = {
              tipo: 'reprogramadores',
              filas:
                await reportesService.getComparacionReprogramadores(
                  filters,
                ),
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

    if (data.tipo === 'rutas-centro') {
      return (
        <DataTable
          columns={RUTAS_CENTRO_COLUMNS}
          data={data.filas}
          getRowId={(fila) => fila.idRuta}
          emptyMessage="No hay datos que coincidan con los filtros aplicados."
          ariaLabel="Rutas por centro"
        />
      );
    }

    if (data.tipo === 'pedidos') {
      if (data.reporte.totalPedidos === 0) {
        return (
          <div className="table-empty">
            No hay datos que coincidan con los filtros aplicados.
          </div>
        );
      }

      const porTipoFiltrado = filtrarSinClasificar(data.reporte.porTipo);

      return (
        <div className="reportes-distribucion">
          <div className="reportes-summary-card">
            <span className="reportes-summary-label">Pedidos únicos</span>
            <strong className="reportes-summary-value">
              {data.reporte.totalPedidos}
            </strong>
            <span className="reportes-summary-meta">
              Tasa de incumplimiento: {data.reporte.tasaIncumplimiento.toFixed(2)}%
            </span>
          </div>
          <section className="reportes-export-section">
            <h2>Por tipo de entrega</h2>
            <DataTable
              columns={TIPO_COLUMNS}
              data={porTipoFiltrado}
              getRowId={(fila) => fila.etiqueta}
              emptyMessage="No hay datos para este reporte."
              ariaLabel="Pedidos por tipo de entrega"
            />
          </section>
          <section className="reportes-export-section">
            <h2>Por urgencia</h2>
            <DataTable
              columns={PRIORIDAD_COLUMNS}
              data={data.reporte.porPrioridad}
              getRowId={(fila) => fila.etiqueta}
              emptyMessage="No hay datos para este reporte."
              ariaLabel="Pedidos por urgencia"
            />
          </section>
        </div>
      );
    }

    if (data.tipo === 'incumplimiento') {
      return (
        <DataTable
          columns={INCUMPLIMIENTO_COLUMNS}
          data={data.filas}
          getRowId={(fila) => fila.idPedido}
          emptyMessage="No hay datos que coincidan con los filtros aplicados."
          ariaLabel="Top incumplimiento"
        />
      );
    }

    if (data.tipo === 'reprogramadores') {
      return (
        <DataTable
          columns={REPROGRAMADORES_COLUMNS}
          data={data.filas}
          getRowId={(fila) => fila.idRepartidor}
          emptyMessage="No hay datos que coincidan con los filtros aplicados."
          ariaLabel="Comparación de reprogramadores"
        />
      );
    }

    if (data.tipo === 'validadas') {
      return (
        <DataTable
          columns={VALIDADAS_COLUMNS}
          data={data.filas}
          getRowId={(fila) => fila.idRuta}
          emptyMessage="No hay datos que coincidan con los filtros aplicados."
          ariaLabel="Rutas validadas"
        />
      );
    }

    return (
      <DataTable
        columns={RENDIMIENTO_COLUMNS}
        data={data.filas}
        getRowId={(fila) => fila.idRepartidor}
        emptyMessage="No hay datos que coincidan con los filtros aplicados."
        ariaLabel="Rendimiento de repartidores"
      />
    );
  };

  const renderGraficos = () => {
    if (!data) {
      return <div className="page-loading">Cargando reporte...</div>;
    }

    const vacio =
      data.tipo === 'pedidos'
        ? data.reporte.totalPedidos === 0
        : data.filas.length === 0;

    if (vacio && data.tipo !== 'pedidos') {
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
      const reporteFiltrado = data.reporte
        ? { ...data.reporte, porTipo: filtrarSinClasificar(data.reporte.porTipo) }
        : null;

      return (
        <div className="reportes-distribucion">
          <div className="reportes-summary-card">
            <span className="reportes-summary-label">Pedidos únicos</span>
            <strong className="reportes-summary-value">
              {data.reporte.totalPedidos}
            </strong>
            <span className="reportes-summary-meta">
              Tasa de incumplimiento: {data.reporte.tasaIncumplimiento.toFixed(2)}%
            </span>
          </div>
          <PedidosPorTipoUrgenciaCharts data={reporteFiltrado} isLoading={isLoading} />
        </div>
      );
    }

    if (data.tipo === 'incumplimiento') {
      return (
        <TopIncumplimientoChart
          data={data.filas}
          isLoading={isLoading}
        />
      );
    }

    if (data.tipo === 'reprogramadores') {
      return (
        <ComparacionReprogramadoresChart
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

  const handleExport = async () => {
    setIsExporting(true);
    setExportError(null);

    try {
      await exportToPdf(
        'reportes-export',
        `reporte-${activeTab}-${fechaArchivo()}`,
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'No se pudo generar el PDF del reporte.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAll = async () => {
    setIsExportingAll(true);
    setExportError(null);

    try {
      const allData = await cargarTodosLosReportes(filters);
      setExportAllData(allData);
      await esperarRenderizadoPdf();
      await exportToPdf(
        'reportes-export-all',
        `reportes-operacionales-${fechaArchivo()}`,
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'No se pudo generar el PDF completo de los reportes.',
      );
    } finally {
      setExportAllData(null);
      setIsExportingAll(false);
    }
  };

  const canExport =
    !isLoading &&
    !error &&
    data !== null &&
    (data.tipo === 'pedidos'
      ? data.reporte.totalPedidos > 0
      : data.filas.length > 0) &&
    !isExporting &&
    !isExportingAll;

  const canExportAll =
    !isLoading && !error && !isExporting && !isExportingAll;

  return (
    <div className="reportes-page">
      <header className="reportes-header">
        <div>
          <h1 className="page-title">
            <BarChart3 size={24} />
            <span>Reportes operacionales</span>
          </h1>
          <p className="page-subtitle">
            Consulta rutas, pedidos, incumplimiento y desempeño de
            repartidores.
          </p>
        </div>
      </header>

      <ReportesFiltersBar
        filters={filters}
        onChange={setFilters}
        mostrarPrioridad={activeTab !== 'pedidos'}
      />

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
        <div className="reportes-toolbar-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleExport}
            disabled={!canExport}
            title="Descargar solo el reporte visible"
          >
            <Download size={16} />
            {isExporting ? 'Generando PDF...' : 'PDF de esta vista'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleExportAll}
            disabled={!canExportAll}
            title="Descargar los seis reportes operacionales en un solo PDF"
          >
            <Download size={16} />
            {isExportingAll ? 'Generando PDF completo...' : 'PDF completo'}
          </button>
          <ViewToggle
            value={viewMode}
            options={VIEW_OPTIONS}
            ariaLabel="Cambiar la visualización del reporte"
            onChange={setViewMode}
          />
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {exportError && <div className="alert-error">{exportError}</div>}

      <div id="reportes-export" className="reportes-export">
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

      {exportAllData && (
        <div
          id="reportes-export-all"
          className="reportes-export-sheet"
          aria-hidden="true"
        >
          <header className="reportes-export-sheet-header">
            <h1>Reportes operacionales</h1>
            <p>Generado el {new Date().toLocaleString('es-ES')}</p>
            <p>{resumenFiltros(filters)}</p>
          </header>

          {viewMode === 'table' ? (
            <>
              <section className="reportes-export-section">
                <h2>Rutas por centro</h2>
                <DataTable
                  columns={RUTAS_CENTRO_COLUMNS}
                  data={exportAllData.rutasCentro}
                  getRowId={(fila) => fila.idRuta}
                  emptyMessage="No hay datos para este reporte."
                />
              </section>
              <section className="reportes-export-section">
                <h2>Tipos y urgencia</h2>
                <div className="reportes-summary-card">
                  <span className="reportes-summary-label">Pedidos únicos</span>
                  <strong className="reportes-summary-value">
                    {exportAllData.pedidos.totalPedidos}
                  </strong>
                  <span className="reportes-summary-meta">
                    Tasa de incumplimiento:{' '}
                    {exportAllData.pedidos.tasaIncumplimiento.toFixed(2)}%
                  </span>
                </div>
                <h3>Por tipo de entrega</h3>
                <DataTable
                  columns={TIPO_COLUMNS}
                  data={filtrarSinClasificar(exportAllData.pedidos.porTipo)}
                  getRowId={(fila) => fila.etiqueta}
                  emptyMessage="No hay datos para este reporte."
                />
                <h3>Por urgencia</h3>
                <DataTable
                  columns={PRIORIDAD_COLUMNS}
                  data={exportAllData.pedidos.porPrioridad}
                  getRowId={(fila) => fila.etiqueta}
                  emptyMessage="No hay datos para este reporte."
                />
              </section>
              <section className="reportes-export-section">
                <h2>Top incumplimiento</h2>
                <DataTable
                  columns={INCUMPLIMIENTO_COLUMNS}
                  data={exportAllData.incumplimiento}
                  getRowId={(fila) => fila.idPedido}
                  emptyMessage="No hay datos para este reporte."
                />
              </section>
              <section className="reportes-export-section">
                <h2>Comparación de reprogramadores</h2>
                <DataTable
                  columns={REPROGRAMADORES_COLUMNS}
                  data={exportAllData.reprogramadores}
                  getRowId={(fila) => fila.idRepartidor}
                  emptyMessage="No hay datos para este reporte."
                />
              </section>
              <section className="reportes-export-section">
                <h2>Rutas validadas</h2>
                <DataTable
                  columns={VALIDADAS_COLUMNS}
                  data={exportAllData.validadas}
                  getRowId={(fila) => fila.idRuta}
                  emptyMessage="No hay datos para este reporte."
                />
              </section>
              <section className="reportes-export-section">
                <h2>Rendimiento de repartidores</h2>
                <DataTable
                  columns={RENDIMIENTO_COLUMNS}
                  data={exportAllData.rendimiento}
                  getRowId={(fila) => fila.idRepartidor}
                  emptyMessage="No hay datos para este reporte."
                />
              </section>
            </>
          ) : (
            <>
              <section className="reportes-export-section">
                <RutasPorCentroChart
                  data={exportAllData.rutasCentro}
                  isLoading={false}
                />
              </section>
              <section className="reportes-export-section">
                <div className="reportes-summary-card">
                  <span className="reportes-summary-label">Pedidos únicos</span>
                  <strong className="reportes-summary-value">{exportAllData.pedidos.totalPedidos}</strong>
                  <span className="reportes-summary-meta">Tasa de incumplimiento: {exportAllData.pedidos.tasaIncumplimiento.toFixed(2)}%</span>
                </div>
                <PedidosPorTipoUrgenciaCharts data={{ ...exportAllData.pedidos, porTipo: filtrarSinClasificar(exportAllData.pedidos.porTipo) }} isLoading={false} />
              </section>
              <section className="reportes-export-section">
                <TopIncumplimientoChart
                  data={exportAllData.incumplimiento}
                  isLoading={false}
                />
              </section>
              <section className="reportes-export-section">
                <ComparacionReprogramadoresChart
                  data={exportAllData.reprogramadores}
                  isLoading={false}
                />
              </section>
              <section className="reportes-export-section">
                <RutasValidadasChart
                  data={exportAllData.validadas}
                  isLoading={false}
                />
              </section>
              <section className="reportes-export-section">
                <RendimientoRepartidoresChart
                  data={exportAllData.rendimiento}
                  isLoading={false}
                />
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
}



