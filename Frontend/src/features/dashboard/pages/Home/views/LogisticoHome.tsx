import { Package, Route, RefreshCw } from 'lucide-react';
import { StatCard } from '../../../components/StatCard';
import { QuickAction } from '../../../components/QuickAction';
import { SectionHeader } from '../../../components/SectionHeader';
import { useLogisticoStats } from '../../../hooks/useLogisticoStats';

/**
 * Home view for users with the `logistico` role.
 *
 * Shows order and route activity, plus quick access to the main actions
 * a logistics coordinator performs daily, using the real API data.
 */
export function CoordinadorHome() {
  const { stats, isLoading } = useLogisticoStats();

  const valor = (metric: number | null): string | number =>
    isLoading || metric === null ? '—' : metric;

  const rutasHint =
    stats.rutasEnCurso === null
      ? 'en ejecución'
      : `${stats.rutasEnCurso} en ejecución`;

  return (
    <>
      <SectionHeader
        title="Actividad de hoy"
        subtitle="Resumen de pedidos y rutas bajo tu gestión"
      />

      <div className="home-stats">
        <StatCard
          label="Pedidos pendientes"
          value={valor(stats.pedidosPendientes)}
          hint="en tus centros asignados"
          accent="teal"
          icon={<Package size={18} />}
        />
        <StatCard
          label="Rutas generadas"
          value={valor(stats.rutasGeneradas)}
          hint={rutasHint}
          accent="yellow"
          icon={<Route size={18} />}
        />
        <StatCard
          label="Reprogramaciones"
          value={valor(stats.reprogramacionesPendientes)}
          hint="solicitadas por repartidores"
          accent="coral"
          icon={<RefreshCw size={18} />}
        />
      </div>

      <SectionHeader title="Acciones rápidas" />

      <div className="home-actions">
        <QuickAction
          label="Gestionar pedidos"
          description="Ver, crear y clasificar pedidos"
          to="/dashboard/pedidos"
          icon={<Package size={20} />}
        />
        <QuickAction
          label="Generar ruta"
          description="Crear una ruta a partir de pedidos"
          to="/dashboard/rutas"
          icon={<Route size={20} />}
        />
        <QuickAction
          label="Resolver reprogramaciones"
          description="Atender solicitudes pendientes"
          to="/dashboard/reprogramaciones"
          icon={<RefreshCw size={20} />}
        />
      </div>
    </>
  );
}
