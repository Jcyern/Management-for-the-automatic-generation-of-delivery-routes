import type { CSSProperties } from 'react';

/**
 * Ordered palette shared by every report chart.
 */
export const CHART_COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
  'var(--color-chart-6)',
];

/**
 * Tooltip styling that follows the application design system.
 */
export const CHART_TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  boxShadow: 'var(--shadow-md)',
  color: 'var(--color-text-main)',
  fontSize: '0.8rem',
};

/**
 * Axis styling shared by cartesian report charts.
 */
export const CHART_AXIS_PROPS = {
  tick: { fill: 'var(--color-text-muted)', fontSize: 12 },
  axisLine: { stroke: 'var(--color-border)' },
  tickLine: false,
} as const;
