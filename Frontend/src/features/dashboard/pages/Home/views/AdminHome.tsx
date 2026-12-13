import { Users, Building2, RefreshCw, BarChart3 } from 'lucide-react';
import { StatCard } from '../../../components/StatCard';
import { QuickAction } from '../../../components/QuickAction';
import { SectionHeader } from '../../../components/SectionHeader';
import { useAdminStats } from '../../../hooks/useAdminStats';

/**
 * Home view for users with the `admin` role.
 *
 * Shows real system metrics: registered users, distribution centers and
 * reschedule requests still waiting for a decision.
 */
export function AdminHome() {
  const { stats, isLoading } = useAdminStats();

  const valor = (metric: number | null): string | number =>
    isLoading || metric === null ? '—' : metric;

  const zonasHint =
    stats.zonas === null ? 'zonas cubiertas' : `${stats.zonas} zonas cubiertas`;

  return (
    <>
      <SectionHeader
        title="Estado del sistema"
        subtitle="Usuarios, infraestructura y solicitudes pendientes"
      />

      <div className="home-stats">
        <StatCard
          label="Usuarios registrados"
          value={valor(stats.usuarios)}
          hint="en los 4 roles del sistema"
          accent="teal"
          icon={<Users size={18} />}
        />
        <StatCard
          label="Centros de distribución"
          value={valor(stats.centros)}
          hint={zonasHint}
          accent="yellow"
          icon={<Building2 size={18} />}
        />
        <StatCard
          label="Reprogramaciones pendientes"
          value={valor(stats.reprogramacionesPendientes)}
          hint="esperando resolución"
          accent="coral"
          icon={<RefreshCw size={18} />}
        />
      </div>

      <SectionHeader title="Acciones rápidas" />

      <div className="home-actions">
        <QuickAction
          label="Gestionar usuarios"
          description="Crear, editar y asignar roles"
          to="/dashboard/usuarios"
          icon={<Users size={20} />}
        />
        <QuickAction
          label="Centros de distribución"
          description="Administrar centros y zonas"
          to="/dashboard/centros"
          icon={<Building2 size={20} />}
        />
        <QuickAction
          label="Ver reportes globales"
          description="Métricas de toda la operación"
          to="/dashboard/reportes"
          icon={<BarChart3 size={20} />}
        />
      </div>
    </>
  );
}
