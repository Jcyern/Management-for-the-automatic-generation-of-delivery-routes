import { DataTable, type DataTableColumn } from '../../../components/common/DataTable';
import type { UsuarioAdmin, UsuarioRol } from '../types/usuario';
import './UsuariosTable.css';

interface UsuariosTableProps {
  /** Users to render. */
  usuarios: UsuarioAdmin[];
}

const ROLE_LABEL: Record<UsuarioRol, string> = {
  administrador: 'Administrador',
  logistico: 'Logístico',
  supervisor: 'Supervisor',
  repartidor: 'Repartidor',
};

function resumenPerfil(usuario: UsuarioAdmin): string {
  if (usuario.repartidor) {
    const total = usuario.repartidor.centros.length;
    return `${usuario.repartidor.flota.nombre} · ${total} ${
      total === 1 ? 'centro' : 'centros'
    }`;
  }

  if (usuario.coordinador) {
    const crear = usuario.coordinador.centrosCrearRuta.length;
    const validar = usuario.coordinador.centrosValidarRuta.length;
    return `Crear: ${crear} · Validar: ${validar}`;
  }

  return 'Sin perfil';
}

const columns: Array<DataTableColumn<UsuarioAdmin>> = [
  {
    id: 'usuario',
    header: 'Usuario',
    accessor: (usuario) => `${usuario.nombre} ${usuario.correo}`,
    render: (usuario) => (
      <div className="usuarios-identity">
        <span className="usuarios-name">{usuario.nombre}</span>
        <span className="usuarios-email">{usuario.correo}</span>
      </div>
    ),
  },
  {
    id: 'rol',
    header: 'Rol',
    accessor: (usuario) => ROLE_LABEL[usuario.rol],
    render: (usuario) => (
      <span className={`usuarios-role usuarios-role--${usuario.rol}`}>
        {ROLE_LABEL[usuario.rol]}
      </span>
    ),
  },
  {
    id: 'estado',
    header: 'Estado',
    accessor: (usuario) => (usuario.activo ? 'En línea' : 'Desconectado'),
    render: (usuario) => (
      <span
        className={`usuarios-status ${
          usuario.activo
            ? 'usuarios-status--active'
            : 'usuarios-status--inactive'
        }`}
        title={
          usuario.activo
            ? 'Activo en los últimos 5 minutos'
            : 'Sin actividad reciente'
        }
      >
        {usuario.activo ? 'En línea' : 'Desconectado'}
      </span>
    ),
  },
  {
    id: 'perfil',
    header: 'Perfil',
    accessor: (usuario) => resumenPerfil(usuario),
    sortable: false,
    render: (usuario) => (
      <span className="usuarios-profile">{resumenPerfil(usuario)}</span>
    ),
  },
];

/**
 * Table that renders the administrative user list with role, status and
 * profile summary columns.
 */
export function UsuariosTable({ usuarios }: UsuariosTableProps) {
  return (
    <DataTable
      columns={columns}
      data={usuarios}
      getRowId={(usuario) => usuario.id}
      emptyMessage="No hay usuarios registrados."
      ariaLabel="Usuarios registrados"
    />
  );
}
