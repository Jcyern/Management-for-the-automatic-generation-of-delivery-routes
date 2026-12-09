import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartContainer } from '../../../components/common/ChartContainer';
import {
  CHART_AXIS_PROPS,
  CHART_COLORS,
  CHART_TOOLTIP_STYLE,
} from '../constants/chartColors';
import type { ComparativaCentroReporte } from '../types/reporte';
import './ComparativaCharts.css';

interface ComparativaChartsProps {
  /** Centers included in the comparison. */
  centros: ComparativaCentroReporte[];

  /** Whether the comparative request is still in progress. */
  isLoading: boolean;
}

interface ComparativaChartRow {
  [clave: string]: string | number;
}

const PRIORIDADES = ['Baja', 'Media', 'Urgente'];

/**
 * Grouped bar chart comparing priority distribution across centers.
 */
export function ComparativaPrioridadesChart({
  centros,
  isLoading,
}: ComparativaChartsProps) {
  const filas: ComparativaChartRow[] = PRIORIDADES.map(
    (prioridad) => {
      const fila: ComparativaChartRow = { prioridad };

      for (const centro of centros) {
        const item = centro.distribucionPrioridades.find(
          (distribucion) => distribucion.etiqueta === prioridad,
        );
        fila[centro.nombre] = item?.porcentaje ?? 0;
      }

      return fila;
    },
  );

  return (
    <ChartContainer
      title="Distribución por prioridad"
      subtitle="Porcentaje de pedidos comparado entre los centros seleccionados."
      isLoading={isLoading}
      isEmpty={centros.length === 0}
    >
      <BarChart data={filas}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="var(--color-border)"
        />
        <XAxis dataKey="prioridad" {...CHART_AXIS_PROPS} />
        <YAxis domain={[0, 100]} unit="%" {...CHART_AXIS_PROPS} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        {centros.map((centro, index) => (
          <Bar
            isAnimationActive={false}
            key={centro.idCentro}
            dataKey={centro.nombre}
            name={centro.nombre}
            fill={CHART_COLORS[index % CHART_COLORS.length]}
            radius={[4, 4, 0, 0]}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

/**
 * Stacked bar chart comparing zone composition per center.
 */
export function ComparativaZonasChart({
  centros,
  isLoading,
}: ComparativaChartsProps) {
  const zonas = [
    ...new Set(
      centros.flatMap((centro) =>
        centro.distribucionZonas.map((zona) => zona.etiqueta),
      ),
    ),
  ];

  const filas: ComparativaChartRow[] = centros.map((centro) => {
    const fila: ComparativaChartRow = { centro: centro.nombre };

    for (const zona of zonas) {
      const item = centro.distribucionZonas.find(
        (distribucion) => distribucion.etiqueta === zona,
      );
      fila[zona] = item?.porcentaje ?? 0;
    }

    return fila;
  });

  return (
    <ChartContainer
      title="Distribución por zona"
      subtitle="Composición porcentual de pedidos por zona y centro."
      isLoading={isLoading}
      isEmpty={centros.length === 0 || zonas.length === 0}
    >
      <BarChart data={filas}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="var(--color-border)"
        />
        <XAxis dataKey="centro" {...CHART_AXIS_PROPS} />
        <YAxis domain={[0, 100]} unit="%" {...CHART_AXIS_PROPS} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        {zonas.map((zona, index) => (
          <Bar
            isAnimationActive={false}
            key={zona}
            dataKey={zona}
            name={zona}
            stackId="zonas"
            fill={CHART_COLORS[index % CHART_COLORS.length]}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

/**
 * Bar chart comparing expected and actual classification compliance.
 */
export function ComparativaCumplimientoChart({
  centros,
  isLoading,
}: ComparativaChartsProps) {
  const filas = centros.map((centro) => ({
    centro: centro.nombre,
    Esperado: centro.cumplimiento.esperado,
    Actual: centro.cumplimiento.actual,
  }));

  return (
    <ChartContainer
      title="Cumplimiento del criterio de balance"
      subtitle="Porcentaje esperado de pedidos clasificados frente al observado en rutas."
      isLoading={isLoading}
      isEmpty={filas.length === 0}
    >
      <BarChart data={filas}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="var(--color-border)"
        />
        <XAxis dataKey="centro" {...CHART_AXIS_PROPS} />
        <YAxis domain={[0, 100]} unit="%" {...CHART_AXIS_PROPS} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        <Bar
          isAnimationActive={false}
          dataKey="Esperado"
          name="Esperado"
          fill="var(--color-chart-4)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          isAnimationActive={false}
          dataKey="Actual"
          name="Actual"
          fill="var(--color-chart-1)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ChartContainer>
  );
}

/**
 * Pie charts showing the actual delivery-type mix of generated routes.
 */
export function ComparativaTiposChart({
  centros,
  isLoading,
}: ComparativaChartsProps) {
  return (
    <div className="comparativa-pies">
      {centros.map((centro) => {
        const filas = centro.distribucionTipos.filter(
          (tipo) => tipo.cantidad > 0,
        );
        const cumplimiento = centro.cumplimiento;

        return (
          <ChartContainer
            key={centro.idCentro}
            title={`Tipos de entrega · ${centro.nombre}`}
            subtitle={
              cumplimiento.evaluado
                ? `Esperado ${cumplimiento.esperado}% clasificado · Actual ${cumplimiento.actual}%`
                : 'Sin rutas generadas para evaluar el criterio.'
            }
            isLoading={isLoading}
            isEmpty={filas.length === 0}
            height={280}
          >
            <PieChart>
              <Pie
                isAnimationActive={false}
                data={filas}
                dataKey="cantidad"
                nameKey="etiqueta"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={90}
                paddingAngle={2}
              >
                {filas.map((tipo, index) => (
                  <Cell
                    key={tipo.etiqueta}
                    fill={CHART_COLORS[index % CHART_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
            </PieChart>
          </ChartContainer>
        );
      })}
    </div>
  );
}
