import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  GitCompareArrows,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewToggle } from '../../../components/common/ViewToggle';
import { ApiError } from '../../../lib/apiClient';
import { useCentrosPedido } from '../../pedidos/hooks/useCentrosPedido';
import {
  ComparativaCumplimientoChart,
  ComparativaPrioridadesChart,
  ComparativaTiposChart,
  ComparativaZonasChart,
} from '../components/ComparativaCharts';
import { reportesService } from '../services/reportesService';
import type {
  ComparativaCentroReporte,
  CumplimientoCriterioReporte,
  DistribucionReporte,
} from '../types/reporte';
import '../../pedidos/components/PedidosTable.css';
import './ComparativaRutas.css';

type ViewMode = 'table' | 'chart';

const VIEW_OPTIONS = [
  { value: 'table', label: 'Vista de tabla' },
  { value: 'chart', label: 'Vista de gráfico' },
] as const;

function etiquetaCumplimiento(
  cumplimiento: CumplimientoCriterioReporte,
): string {
  if (!cumplimiento.evaluado) return 'Sin datos';
  return cumplimiento.cumple ? 'Cumple' : 'No cumple';
}

function claseCumplimiento(
  cumplimiento: CumplimientoCriterioReporte,
): string {
  if (!cumplimiento.evaluado) {
    return 'comparativa-compliance comparativa-compliance--none';
  }
  return cumplimiento.cumple
    ? 'comparativa-compliance comparativa-compliance--ok'
    : 'comparativa-compliance comparativa-compliance--bad';
}

function DistribucionChips({
  items,
  vacio,
}: {
  items: DistribucionReporte[];
  vacio: string;
}) {
  if (items.length === 0) {
    return <span className="comparativa-muted">{vacio}</span>;
  }

  return (
    <div className="comparativa-chips">
      {items.map((item) => (
        <span
          key={item.etiqueta}
          className="comparativa-chip"
          title={`${item.cantidad} pedidos`}
        >
          {item.etiqueta}
          <strong>{item.porcentaje}%</strong>
        </span>
      ))}
    </div>
  );
}

/**
 * Page that compares order distributions and route balance criteria between
 * multiple distribution centers.
 */
export function ComparativaRutas() {
  const { centros, isLoading: isLoadingCentros, error: centrosError } =
    useCentrosPedido('visible');
  const [selectedCentros, setSelectedCentros] = useState<number[]>([]);
  const [data, setData] = useState<ComparativaCentroReporte[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const initialSelectionDone = useRef(false);

  useEffect(() => {
    if (!initialSelectionDone.current && centros.length > 0) {
      initialSelectionDone.current = true;
      setSelectedCentros(
        centros.slice(0, Math.min(2, centros.length)).map(
          (centro) => centro.id,
        ),
      );
    }
  }, [centros]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (selectedCentros.length === 0) {
        setData([]);
        setIsLoading(false);
        setError(null);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const resultado =
          await reportesService.getComparativa(selectedCentros);

        if (!cancelled) setData(resultado);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'No se pudo cargar la comparativa',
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
  }, [selectedCentros]);

  const toggleCentro = (idCentro: number) => {
    setSelectedCentros((actuales) =>
      actuales.includes(idCentro)
        ? actuales.filter((id) => id !== idCentro)
        : [...actuales, idCentro],
    );
  };

  const renderTabla = () => {
    if (data.length === 0) {
      return (
        <div className="table-empty">
          Selecciona al menos un centro para construir la comparativa.
        </div>
      );
    }

    return (
      <div className="table-wrapper">
        <table className="pedidos-table comparativa-table">
          <thead>
            <tr>
              <th>Centro</th>
              <th>Pedidos</th>
              <th>Rutas</th>
              <th>Distribución por zona</th>
              <th>Distribución por prioridad</th>
              <th>Tipos de entrega en rutas</th>
              <th>Cumplimiento de criterios</th>
            </tr>
          </thead>
          <tbody>
            {data.map((centro) => (
              <tr key={centro.idCentro}>
                <td className="cell-centro">{centro.nombre}</td>
                <td>
                  {centro.totalPedidos}
                  <span className="comparativa-muted-block">
                    {centro.totalPedidosEnRuta} en ruta
                  </span>
                </td>
                <td>{centro.totalRutas}</td>
                <td>
                  <DistribucionChips
                    items={centro.distribucionZonas}
                    vacio="Sin pedidos"
                  />
                </td>
                <td>
                  <DistribucionChips
                    items={centro.distribucionPrioridades}
                    vacio="Sin pedidos"
                  />
                </td>
                <td>
                  <DistribucionChips
                    items={centro.distribucionTipos.filter(
                      (tipo) => tipo.cantidad > 0,
                    )}
                    vacio="Sin rutas generadas"
                  />
                </td>
                <td>
                  <span className={claseCumplimiento(centro.cumplimiento)}>
                    {etiquetaCumplimiento(centro.cumplimiento)}
                  </span>
                  <span className="comparativa-muted-block">
                    Esperado {centro.cumplimiento.esperado}% · Actual{' '}
                    {centro.cumplimiento.actual}%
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
    if (data.length === 0 && !isLoading) {
      return (
        <div className="table-empty">
          Selecciona al menos un centro para construir la comparativa.
        </div>
      );
    }

    return (
      <div className="comparativa-charts">
        <ComparativaPrioridadesChart
          centros={data}
          isLoading={isLoading}
        />
        <ComparativaZonasChart centros={data} isLoading={isLoading} />
        <ComparativaCumplimientoChart
          centros={data}
          isLoading={isLoading}
        />
        <ComparativaTiposChart centros={data} isLoading={isLoading} />
      </div>
    );
  };

  return (
    <div className="reportes-page comparativa-page">
      <header className="reportes-header">
        <div>
          <h1 className="page-title">
            <GitCompareArrows size={24} />
            <span>Comparativa de rutas</span>
          </h1>
          <p className="page-subtitle">
            Contrasta la distribución de pedidos y el criterio de balance
            entre varios centros.
          </p>
        </div>
        <Link className="btn-secondary" to="/dashboard/reportes">
          <ArrowLeft size={16} />
          Volver a reportes
        </Link>
      </header>

      <section className="comparativa-filters">
        <div className="comparativa-filters-header">
          <span className="comparativa-filters-title">
            <Building2 size={16} />
            Centros a comparar
          </span>
          <span className="comparativa-muted">
            {selectedCentros.length} seleccionados
          </span>
        </div>

        {isLoadingCentros && (
          <div className="comparativa-muted">
            Cargando centros disponibles...
          </div>
        )}

        {centrosError && <div className="alert-error">{centrosError}</div>}

        {!isLoadingCentros && !centrosError && centros.length === 0 && (
          <div className="comparativa-muted">
            No hay centros visibles para tu usuario.
          </div>
        )}

        <div className="comparativa-centros">
          {centros.map((centro) => {
            const selected = selectedCentros.includes(centro.id);

            return (
              <label
                key={centro.id}
                className={`comparativa-centro ${
                  selected ? 'comparativa-centro--selected' : ''
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => toggleCentro(centro.id)}
                />
                <span>{centro.nombre}</span>
              </label>
            );
          })}
        </div>

        {selectedCentros.length > 0 && (
          <button
            type="button"
            className="reportes-filter-clear"
            onClick={() => setSelectedCentros([])}
          >
            Limpiar selección
          </button>
        )}
      </section>

      <div className="reportes-toolbar">
        <div className="comparativa-toolbar-label">
          <BarChart3 size={16} />
          Visualización
        </div>
        <ViewToggle
          value={viewMode}
          options={VIEW_OPTIONS}
          ariaLabel="Cambiar la visualización de la comparativa"
          onChange={setViewMode}
        />
      </div>

      {error && <div className="alert-error">{error}</div>}

      {!error &&
        (viewMode === 'table' ? renderTabla() : renderGraficos())}
    </div>
  );
}
