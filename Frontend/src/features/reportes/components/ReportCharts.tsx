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
  CHART_TOOLTIP_STYLE,
} from '../constants/chartColors';
import { filtrarSinClasificar } from '../utils/fechasReporte';
import type {
  ComparacionReprogramadorReporte,
  DistribucionReporte,
  PedidosPorTipoUrgenciaReporte,
  RendimientoRepartidorReporte,
  RutaPorCentroReporte,
  RutaValidadaReporte,
  TopIncumplimientoReporte,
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

interface DistribucionRow {
  etiqueta: string;
  cantidad: number;
  porcentaje: number;
}

interface NonComplianceRow {
  pedido: string;
  tasaIncumplimiento: number;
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

function aFilas(distribucion: DistribucionReporte[]): DistribucionRow[] {
  return distribucion.map((fila) => ({
    etiqueta: fila.etiqueta,
    cantidad: fila.cantidad,
    porcentaje: fila.porcentaje,
  }));
}

/**
 * Bar charts showing unique orders grouped by delivery type and urgency.
 */
export function PedidosPorTipoUrgenciaCharts({
  data,
  isLoading,
}: {
  data: PedidosPorTipoUrgenciaReporte | null;
  isLoading: boolean;
}) {
  const porTipo = aFilas(filtrarSinClasificar(data?.porTipo ?? []));
  const porPrioridad = aFilas(data?.porPrioridad ?? []);
  const vacio = !data || data.totalPedidos === 0;

  return (
    <div className="reportes-charts-grid">
      <ChartContainer
        title="Pedidos por tipo de entrega"
        subtitle="Pedidos únicos del periodo agrupados por tipo (sin 'Sin clasificar')."
        isLoading={isLoading}
        isEmpty={vacio}
      >
        <BarChart data={porTipo}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--color-border)"
          />
          <XAxis dataKey="etiqueta" {...CHART_AXIS_PROPS} />
          <YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
          <Bar
            isAnimationActive={false}
            dataKey="cantidad"
            name="Pedidos"
            fill="var(--color-chart-1)"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ChartContainer>
      <ChartContainer
        title="Pedidos por urgencia"
        subtitle="Pedidos únicos del periodo agrupados por prioridad."
        isLoading={isLoading}
        isEmpty={vacio}
      >
        <BarChart data={porPrioridad}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--color-border)"
          />
          <XAxis dataKey="etiqueta" {...CHART_AXIS_PROPS} />
          <YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
          <Bar
            isAnimationActive={false}
            dataKey="cantidad"
            name="Pedidos"
            fill="var(--color-chart-4)"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ChartContainer>
    </div>
  );
}

/**
 * Bar chart ranking the orders with the highest non-compliance rate.
 */
export function TopIncumplimientoChart({
  data,
  isLoading,
}: ReportChartProps<TopIncumplimientoReporte>) {
  const filas: NonComplianceRow[] = data.map((fila) => ({
    pedido: fila.destinatario,
    tasaIncumplimiento: fila.tasaIncumplimiento,
  }));

  return (
    <ChartContainer
      title="Top incumplimiento"
      subtitle="Porcentaje de fallos y reprogramaciones sobre los intentos de entrega."
      isLoading={isLoading}
      isEmpty={filas.length === 0}
    >
      <BarChart data={filas} layout="vertical">
        <CartesianGrid
          strokeDasharray="3 3"
          horizontal={false}
          stroke="var(--color-border)"
        />
        <XAxis
          type="number"
          domain={[0, 100]}
          unit="%"
          {...CHART_AXIS_PROPS}
        />
        <YAxis
          dataKey="pedido"
          type="category"
          width={150}
          {...CHART_AXIS_PROPS}
        />
        <Tooltip
          contentStyle={CHART_TOOLTIP_STYLE}
          formatter={(value) => [`${value}%`, 'Tasa de incumplimiento']}
        />
        <Bar
          isAnimationActive={false}
          dataKey="tasaIncumplimiento"
          name="Tasa de incumplimiento"
          fill="var(--color-chart-2)"
          radius={[0, 4, 4, 0]}
        />
      </BarChart>
    </ChartContainer>
  );
}

/**
 * Bar chart comparing reprogramming requesters with their fleet average.
 */
export function ComparacionReprogramadoresChart({
  data,
  isLoading,
}: ReportChartProps<ComparacionReprogramadorReporte>) {
  const filas = data.map((fila) => ({
    repartidor: fila.repartidor,
    tasaATiempo: fila.tasaATiempo,
    promedioFlota: fila.promedioFlota,
  }));

  return (
    <ChartContainer
      title="Reprogramadores frente a su flota"
      subtitle="Tasa a tiempo del repartidor comparada con el promedio de su flota."
      isLoading={isLoading}
      isEmpty={filas.length === 0}
    >
      <BarChart data={filas}>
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
          formatter={(value) => [`${value}%`]}
        />
        <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
        <Bar
          isAnimationActive={false}
          dataKey="tasaATiempo"
          name="Repartidor"
          fill="var(--color-chart-1)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          isAnimationActive={false}
          dataKey="promedioFlota"
          name="Promedio de flota"
          fill="var(--color-chart-4)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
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
