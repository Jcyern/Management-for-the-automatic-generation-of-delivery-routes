import type { ChangeEvent } from 'react';
import { useCentrosPedido } from '../../pedidos/hooks/useCentrosPedido';
import { PRIORIDAD_LABELS } from '../../pedidos/constants/pedidoLabels';
import type { Prioridad } from '../../pedidos/types/pedido';
import type { ReporteFilters } from '../types/reporte';
import './ReportesFiltersBar.css';

interface ReportesFiltersBarProps {
  /** Current report filters. */
  filters: ReporteFilters;

  /** Callback fired whenever any filter changes. */
  onChange: (filters: ReporteFilters) => void;

  /** Whether to show the priority filter. */
  mostrarPrioridad?: boolean;
}

/**
 * Filter bar shared by all operational reports.
 */
export function ReportesFiltersBar({
  filters,
  onChange,
  mostrarPrioridad = true,
}: ReportesFiltersBarProps) {
  const { centros } = useCentrosPedido('visible');

  const update = (patch: Partial<ReporteFilters>) => {
    onChange({ ...filters, ...patch });
  };

  const handleCentro = (event: ChangeEvent<HTMLSelectElement>) => {
    update({
      idCentro: event.target.value
        ? Number(event.target.value)
        : undefined,
    });
  };

  const handlePrioridad = (event: ChangeEvent<HTMLSelectElement>) => {
    update({
      prioridad: (event.target.value || undefined) as
        | Prioridad
        | undefined,
    });
  };

  return (
    <div className="reportes-filters">
      <label className="reportes-filter-field">
        <span>Centro</span>
        <select value={filters.idCentro ?? ''} onChange={handleCentro}>
          <option value="">Todos los centros</option>
          {centros.map((centro) => (
            <option key={centro.id} value={centro.id}>
              {centro.nombre}
            </option>
          ))}
        </select>
      </label>

      <label className="reportes-filter-field">
        <span>Desde</span>
        <input
          type="date"
          value={filters.fechaDesde ?? ''}
          onChange={(event) =>
            update({ fechaDesde: event.target.value || undefined })
          }
        />
      </label>

      <label className="reportes-filter-field">
        <span>Hasta</span>
        <input
          type="date"
          value={filters.fechaHasta ?? ''}
          onChange={(event) =>
            update({ fechaHasta: event.target.value || undefined })
          }
        />
      </label>

      {mostrarPrioridad && (
        <label className="reportes-filter-field">
          <span>Prioridad</span>
          <select
            value={filters.prioridad ?? ''}
            onChange={handlePrioridad}
          >
            <option value="">Todas las prioridades</option>
            {(Object.keys(PRIORIDAD_LABELS) as Prioridad[]).map((key) => (
              <option key={key} value={key}>
                {PRIORIDAD_LABELS[key]}
              </option>
            ))}
          </select>
        </label>
      )}

      <button
        type="button"
        className="reportes-filter-clear"
        onClick={() => onChange({})}
      >
        Limpiar filtros
      </button>
    </div>
  );
}
