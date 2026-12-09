import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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
import type {
  PedidoMasGestionadoReporte,
  RendimientoRepartidorReporte,
  RutaPorCentroReporte,
  RutaValidadaReporte,
} from '../types/reporte';

interface ReportChartProps<T> {
  /** Rows returned by the active report endpoint. */
  data: T[];

  /** Whether the report request is still in progress. */
  isLoading: boolean;
}

interface RoutesByCenterRow {
  centro: string;
  rutas: number;
  pedidos: number;
}

interface ManagedOrdersRow {
  zona: string;
  cantidad: number;
}

interface ValidatedRoutesRow {
  resultado: string;
  cantidad: number;
}

interface DriverPerformanceRow {
  repartidor: string;
  tasaATiempo: number;
  rutasAsignadas: number;
}

/**
 * Bar chart comparing generated routes and orders per distribution center.
 */
export function RutasPorCentroChart({
  data,
  isLoading,
}: ReportChartProps<RutaPorCentroReporte>) {
  const porCentro = new Map<string, RoutesByCenterRow>();

  for (const fila of data) {
    const actual = porCentro.get(fila.centro) ?? {
      centro: fila.centro,
      rutas: 0,
      pedidos: 0,
    };
    actual.rutas += 1;
    actual.pedidos += fila.cantidadPedidos;
    porCentro.set(fila.centro, actual);
  }

  return (
    <ChartContainer
      title="Rutas y pedidos por centro"
      subtitle="Comparación de volumen operativo entre centros."
      isLoading={isLoading}
      isEmpty={data.length === 0}
    >
      <BarChart data={[...porCentro.values()]}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="var(--color-border)"
        />
        <XAxis dataKey="centro" {...CHART_AXIS_PROPS} />
        <YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        <Bar
          isAnimationActive={false}
          dataKey="rutas"
          name="Rutas"
          fill="var(--color-chart-1)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          isAnimationActive={false}
          dataKey="pedidos"
          name="Pedidos"
          fill="var(--color-chart-4)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ChartContainer>
  );
}

/**
 * Pie chart showing the share of managed orders per zone.
 */
export function PedidosMasGestionadosChart({
  data,
  isLoading,
}: ReportChartProps<PedidoMasGestionadoReporte>) {
  const porZona = new Map<string, ManagedOrdersRow>();

  for (const fila of data) {
    const actual = porZona.get(fila.zona) ?? {
      zona: fila.zona,
      cantidad: 0,
    };
    actual.cantidad += fila.cantidad;
    porZona.set(fila.zona, actual);
  }

  const filas = [...porZona.values()];

  return (
    <ChartContainer
      title="Pedidos gestionados por zona"
      subtitle="Participación de cada zona sobre el total filtrado."
      isLoading={isLoading}
      isEmpty={filas.length === 0}
    >
      <PieChart>
        <Pie
          isAnimationActive={false}
          data={filas}
          dataKey="cantidad"
          nameKey="zona"
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={95}
          paddingAngle={2}
        >
          {filas.map((fila, index) => (
            <Cell
              key={fila.zona}
              fill={CHART_COLORS[index % CHART_COLORS.length]}
            />
          ))}
        </Pie>
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
      </PieChart>
    </ChartContainer>
  );
}

/**
 * Pie chart comparing approved and rejected route validations.
 */
export function RutasValidadasChart({
  data,
  isLoading,
}: ReportChartProps<RutaValidadaReporte>) {
  const aprobadas = data.filter((fila) => fila.aprobada).length;
  const filas: ValidatedRoutesRow[] = [
    { resultado: 'Aprobadas', cantidad: aprobadas },
    { resultado: 'Rechazadas', cantidad: data.length - aprobadas },
  ];

  return (
    <ChartContainer
      title="Resultado de validaciones"
      subtitle="Proporción de rutas aprobadas y rechazadas."
      isLoading={isLoading}
      isEmpty={data.length === 0}
    >
      <PieChart>
        <Pie
          isAnimationActive={false}
          data={filas}
          dataKey="cantidad"
          nameKey="resultado"
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={95}
          paddingAngle={2}
        >
          {filas.map((fila, index) => (
            <Cell
              key={fila.resultado}
              fill={
                index === 0
                  ? 'var(--color-chart-1)'
                  : 'var(--color-chart-2)'
              }
            />
          ))}
        </Pie>
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
      </PieChart>
    </ChartContainer>
  );
}

/**
 * Line chart tracking on-time performance for each driver.
 */
export function RendimientoRepartidoresChart({
  data,
  isLoading,
}: ReportChartProps<RendimientoRepartidorReporte>) {
  const filas: DriverPerformanceRow[] = data.map((fila) => ({
    repartidor: fila.repartidor,
    tasaATiempo: fila.tasaATiempo,
    rutasAsignadas: fila.rutasAsignadas,
  }));

  return (
    <ChartContainer
      title="Rendimiento de repartidores"
      subtitle="Porcentaje de paradas completadas dentro del tiempo previsto."
      isLoading={isLoading}
      isEmpty={filas.length === 0}
    >
      <LineChart data={filas}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="var(--color-border)"
        />
        <XAxis dataKey="repartidor" {...CHART_AXIS_PROPS} />
        <YAxis
          domain={[0, 100]}
          unit="%"
          {...CHART_AXIS_PROPS}
        />
        <Tooltip
          contentStyle={CHART_TOOLTIP_STYLE}
          formatter={(value) => [`${value}%`, 'Tasa a tiempo']}
        />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        <Line
          isAnimationActive={false}
          type="monotone"
          dataKey="tasaATiempo"
          name="Tasa a tiempo"
          stroke="var(--color-chart-1)"
          strokeWidth={3}
          dot={{ r: 4, fill: 'var(--color-chart-1)' }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ChartContainer>
  );
}
