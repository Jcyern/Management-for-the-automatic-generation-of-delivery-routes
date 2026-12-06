import type { ReactNode } from 'react';
import { ResponsiveContainer } from 'recharts';
import './ChartContainer.css';

interface ChartContainerProps {
  /** Title displayed above the chart. */
  title: string;

  /** Optional supporting text displayed below the title. */
  subtitle?: string;

  /** Whether the chart data is still loading. */
  isLoading?: boolean;

  /** Whether the dataset is empty after filtering. */
  isEmpty?: boolean;

  /** Message displayed when the dataset is empty. */
  emptyMessage?: string;

  /** Height of the responsive chart area in pixels. */
  height?: number;

  /** Recharts element rendered inside the responsive area. */
  children: ReactNode;
}

/**
 * Responsive card that standardizes chart titles, loading, empty and error
 * states across every report.
 */
export function ChartContainer({
  title,
  subtitle,
  isLoading = false,
  isEmpty = false,
  emptyMessage = 'No hay datos disponibles para este gráfico.',
  height = 320,
  children,
}: ChartContainerProps) {
  return (
    <section className="chart-container">
      <header className="chart-container-header">
        <h3 className="chart-container-title">{title}</h3>
        {subtitle && (
          <p className="chart-container-subtitle">{subtitle}</p>
        )}
      </header>

      {isLoading && (
        <div className="chart-container-state" style={{ height }}>
          Cargando gráfico...
        </div>
      )}

      {!isLoading && isEmpty && (
        <div className="chart-container-state" style={{ height }}>
          {emptyMessage}
        </div>
      )}

      {!isLoading && !isEmpty && (
        <div className="chart-container-canvas" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
