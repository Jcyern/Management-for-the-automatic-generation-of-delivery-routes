import { Route, RefreshCw, ClipboardCheck, Building2, Truck } from 'lucide-react';
import { useAuth } from '../../../../auth/context/AuthContext';
import { StatCard } from '../../../components/StatCard';
import { QuickAction } from '../../../components/QuickAction';
import { SectionHeader } from '../../../components/SectionHeader';
import { useRepartidorStats } from '../../../hooks/useRepartidorStats';

/**
 * Home view for users with the `repartidor` role.
 *
 * Focuses on the routes assigned to the delivery person and their pending
 * deliveries, using the real data returned by the API.
 */
export function RepartidorHome() {
  const { user } = useAuth();
  const { stats, isLoading } = useRepartidorStats();

  const valor = (metric: number | null): string | number =>
    isLoading || metric === null ? '—' : metric;

  const rutasHint =
    stats.rutasEnCurso === null
      ? 'en ejecución'
      : `${stats.rutasEnCurso} en ejecución`;
  const entregasHint =
    stats.entregasProgramadas === null
      ? 'programadas'
      : `de ${stats.entregasProgramadas} programadas`;

  return (
    <>
      <SectionHeader
        title="Tu jornada"
        subtitle="Estado de tus rutas y entregas asignadas"
      />

      {user?.flotaNombre && (
        <div className="home-fleet" role="note">
          <Truck size={16} aria-hidden="true" />
          <span className="home-fleet-label">Mi flota</span>
          <strong className="home-fleet-name">{user.flotaNombre}</strong>
        </div>
      )}

      <div className="home-stats">
        <StatCard
          label="Rutas asignadas"
          value={valor(stats.rutasAsignadas)}
          hint={rutasHint}
          accent="teal"
          icon={<Route size={18} />}
        />
        <StatCard
          label="Entregas pendientes"
          value={valor(stats.entregasPendientes)}
          hint={entregasHint}
          accent="yellow"
        />
        <StatCard
          label="Reprogramaciones"
          value={valor(stats.reprogramacionesPendientes)}
          hint="esperando respuesta"
          accent="coral"
          icon={<RefreshCw size={18} />}
        />
      </div>

      <SectionHeader title="Acciones rápidas" />

      <div className="home-actions">
        <QuickAction
          label="Mis rutas"
          description="Ver detalle y actualizar estado"
          to="/dashboard/rutas"
          icon={<Route size={20} />}
        />
        <QuickAction
          label="Mis centros"
          description="Consultar tus centros de distribución asignados"
          to="/dashboard/centros"
          icon={<Building2 size={20} />}
        />
        <QuickAction
          label="Solicitar reprogramación"
          description="Reprogramar una entrega pendiente"
          to="/dashboard/reprogramaciones"
          icon={<RefreshCw size={20} />}
        />
        <QuickAction
          label="Mis entregas"
          description="Consultar historial de entregas"
          to="/dashboard/mis-entregas"
          icon={<ClipboardCheck size={20} />}
        />
      </div>
    </>
  );
}
