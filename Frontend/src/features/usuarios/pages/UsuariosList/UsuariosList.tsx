import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Modal } from '../../../../components/common/Modal';
import { useAuth } from '../../../auth/context/AuthContext';
import { usePermissions } from '../../../../hooks/usePermissions';
import { ApiError } from '../../../../lib/apiClient';
import { UsuarioForm } from '../../components/UsuarioForm';
import { UsuariosTable } from '../../components/UsuariosTable';
import { useUsuarios } from '../../hooks/useUsuarios';
import { usuariosService } from '../../services/usuariosService';
import type { CrearUsuarioInput, UsuarioAdmin } from '../../types/usuario';
import './UsuariosList.css';

/**
 * Page that lists every registered user and lets administrators create new
 * users and remove existing accounts.
 */
export function UsuariosList() {
  const { usuarios, isLoading, error, refresh } = useUsuarios();
  const { canManageUsers } = usePermissions();
  const { user } = useAuth();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionOk, setActionOk] = useState<string | null>(null);

  const [usuarioAEliminar, setUsuarioAEliminar] =
    useState<UsuarioAdmin | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const openCreate = () => {
    setActionError(null);
    setActionOk(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setActionError(null);
  };

  const openDelete = (usuario: UsuarioAdmin) => {
    setActionOk(null);
    setDeleteError(null);
    setUsuarioAEliminar(usuario);
  };

  const closeDelete = () => {
    if (isDeleting) return;
    setUsuarioAEliminar(null);
    setDeleteError(null);
  };

  const handleSubmit = async (data: CrearUsuarioInput) => {
    setIsSubmitting(true);
    setActionError(null);
    setActionOk(null);

    try {
      await usuariosService.create(data);
      setIsModalOpen(false);
      setActionOk(`El usuario "${data.nombre}" fue creado correctamente.`);
      refresh();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Error al crear el usuario',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!usuarioAEliminar) return;

    const usuario = usuarioAEliminar;
    setIsDeleting(true);
    setDeleteError(null);
    setActionOk(null);

    try {
      await usuariosService.remove(usuario.id);
      setUsuarioAEliminar(null);
      setActionOk(
        `El usuario "${usuario.nombre}" fue eliminado correctamente. Su historial se conserva.`,
      );
      refresh();
    } catch (err) {
      setDeleteError(
        err instanceof ApiError
          ? err.message
          : 'Error al eliminar el usuario',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="usuarios-list">
      <header className="usuarios-list-header">
        <div>
          <h1>Usuarios</h1>
          <p className="usuarios-list-subtitle">
            {usuarios.length} usuarios registrados
          </p>
        </div>

        {canManageUsers && (
          <button
            className="usuarios-list-new"
            type="button"
            onClick={openCreate}
          >
            <UserPlus size={16} />
            <span>Nuevo usuario</span>
          </button>
        )}
      </header>

      {!isLoading && error && (
        <div className="usuarios-list-error">
          <span>{error}</span>
          <button
            className="usuarios-list-retry"
            type="button"
            onClick={refresh}
          >
            Reintentar
          </button>
        </div>
      )}

      {actionError && !isModalOpen && (
        <div className="usuarios-list-error">
          <span>{actionError}</span>
        </div>
      )}

      {actionOk && (
        <div className="usuarios-list-ok">
          <span>{actionOk}</span>
        </div>
      )}

      {isLoading && (
        <div className="usuarios-list-status">Cargando usuarios...</div>
      )}

      {!isLoading && !error && (
        <UsuariosTable
          usuarios={usuarios}
          canManage={canManageUsers}
          currentUserId={user ? String(user.id) : undefined}
          onDelete={openDelete}
        />
      )}

      <Modal
        isOpen={isModalOpen}
        title="Nuevo usuario"
        onClose={closeModal}
      >
        {actionError && (
          <div className="usuarios-list-error">
            <span>{actionError}</span>
          </div>
        )}

        <UsuarioForm
          onSubmit={handleSubmit}
          onCancel={closeModal}
          isSubmitting={isSubmitting}
        />
      </Modal>

      <Modal
        isOpen={usuarioAEliminar !== null}
        title="Eliminar usuario"
        onClose={closeDelete}
        footer={
          <>
            <button
              type="button"
              className="usuarios-delete-cancel"
              onClick={closeDelete}
              disabled={isDeleting}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="usuarios-delete-confirm"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </button>
          </>
        }
      >
        {usuarioAEliminar && (
          <>
            <p className="usuarios-delete-text">
              ¿Seguro que quieres eliminar a{' '}
              <strong>{usuarioAEliminar.nombre}</strong> (
              {usuarioAEliminar.correo})?
            </p>
            <p className="usuarios-delete-hint">
              El usuario dejará de aparecer en la lista y no podrá iniciar
              sesión. Sus pedidos, rutas, asignaciones y reprogramaciones se
              conservan en el historial.
            </p>
          </>
        )}

        {deleteError && (
          <div className="usuarios-list-error">
            <span>{deleteError}</span>
          </div>
        )}
      </Modal>
    </div>
  );
}
