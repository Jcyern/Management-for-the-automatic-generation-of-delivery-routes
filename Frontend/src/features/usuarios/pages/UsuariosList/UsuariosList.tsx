import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Modal } from '../../../../components/common/Modal';
import { usePermissions } from '../../../../hooks/usePermissions';
import { ApiError } from '../../../../lib/apiClient';
import { UsuarioForm } from '../../components/UsuarioForm';
import { UsuariosTable } from '../../components/UsuariosTable';
import { useUsuarios } from '../../hooks/useUsuarios';
import { usuariosService } from '../../services/usuariosService';
import type { CrearUsuarioInput } from '../../types/usuario';
import './UsuariosList.css';

/**
 * Page that lists every registered user and lets administrators create
 * users with the roles supported by the platform.
 */
export function UsuariosList() {
  const { usuarios, isLoading, error, refresh } = useUsuarios();
  const { canManageUsers } = usePermissions();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionOk, setActionOk] = useState<string | null>(null);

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

      {!isLoading && !error && <UsuariosTable usuarios={usuarios} />}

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
    </div>
  );
}
