import { useMemo, type ChangeEvent } from 'react';
import { useCentrosPedido } from '../hooks/useCentrosPedido';
import type {
  PedidoFilters,
  TipoEntrega,
  Prioridad,
  EstadoPedido,
} from '../types/pedido';
import {
  TIPO_ENTREGA_LABELS,
  PRIORIDAD_LABELS,
  ESTADO_LABELS,
} from '../constants/pedidoLabels';
import './PedidoFiltersBar.css';

interface PedidoFiltersBarProps {
  /** Current filters. */
  filters: PedidoFilters;

  /** Callback fired when any filter changes. */
  onChange: (filters: PedidoFilters) => void;
}

/**
 * Filter bar for the orders list.
 *
 * Provides a search input and dropdowns for center, zone, type, priority and
 * state.
 */
export function PedidoFiltersBar({ filters, onChange }: PedidoFiltersBarProps) {
  const { centros } = useCentrosPedido('visible');

  const zonas = useMemo(() => {
    const byId = new Map<number, string>();

    for (const centro of centros) {
      if (
        filters.centroId !== undefined &&
        centro.id !== filters.centroId
      ) {
        continue;
      }

      for (const zona of centro.zonas) {
        byId.set(zona.id, zona.nombre);
      }
    }

    return [...byId.entries()]
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [centros, filters.centroId]);

  const update = (patch: Partial<PedidoFilters>) => {
    onChange({ ...filters, ...patch });
  };

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    update({ search: e.target.value });
  };

  const handleSelect = <K extends keyof PedidoFilters>(key: K) =>
    (e: ChangeEvent<HTMLSelectElement>) => {
      update({ [key]: e.target.value || undefined } as Partial<PedidoFilters>);
    };

  const handleCentro = (e: ChangeEvent<HTMLSelectElement>) => {
    const centroId = e.target.value
      ? Number(e.target.value)
      : undefined;
    const centro = centros.find((item) => item.id === centroId);
    const zonaValida =
      centroId === undefined ||
      centro?.zonas.some((zona) => zona.id === filters.zonaId);

    update({
      centroId,
      ...(zonaValida ? {} : { zonaId: undefined }),
    });
  };

  const handleZona = (e: ChangeEvent<HTMLSelectElement>) => {
    update({
      zonaId: e.target.value ? Number(e.target.value) : undefined,
    });
  };

  return (
    <div className="filters-bar">
      <input
        type="search"
        className="filters-search"
        placeholder="Buscar por id, destinatario o dirección..."
        value={filters.search ?? ''}
        onChange={handleSearch}
      />

      <select
        className="filters-select"
        value={filters.centroId ?? ''}
        onChange={handleCentro}
      >
        <option value="">Centro</option>
        {centros.map((centro) => (
          <option key={centro.id} value={centro.id}>
            {centro.nombre}
          </option>
        ))}
      </select>

      <select
        className="filters-select"
        value={filters.zonaId ?? ''}
        onChange={handleZona}
      >
        <option value="">Zona</option>
        {zonas.map((zona) => (
          <option key={zona.id} value={zona.id}>
            {zona.nombre}
          </option>
        ))}
      </select>

      <select className="filters-select" value={filters.tipoEntrega ?? ''} onChange={handleSelect('tipoEntrega')}>
        <option value="">Tipo de entrega</option>
        {(Object.keys(TIPO_ENTREGA_LABELS) as TipoEntrega[]).map((key) => (
          <option key={key} value={key}>
            {TIPO_ENTREGA_LABELS[key]}
          </option>
        ))}
      </select>

      <select className="filters-select" value={filters.prioridad ?? ''} onChange={handleSelect('prioridad')}>
        <option value="">Prioridad</option>
        {(Object.keys(PRIORIDAD_LABELS) as Prioridad[]).map((key) => (
          <option key={key} value={key}>
            {PRIORIDAD_LABELS[key]}
          </option>
        ))}
      </select>

      <select className="filters-select" value={filters.estado ?? ''} onChange={handleSelect('estado')}>
        <option value="">Estado</option>
        {(Object.keys(ESTADO_LABELS) as EstadoPedido[]).map((key) => (
          <option key={key} value={key}>
            {ESTADO_LABELS[key]}
          </option>
        ))}
      </select>
    </div>
  );
}
