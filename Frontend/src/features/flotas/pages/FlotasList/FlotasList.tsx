import { useState } from 'react';
import { Layers } from 'lucide-react';
import { useFlotas } from '../../hooks/useFlotas';
import { flotasService } from '../../services/flotasService';
import { usePermissions } from '../../../../hooks/usePermissions';
import { Modal } from '../../../../components/common/Modal';
import { ApiError } from '../../../../lib/apiClient';
import { FlotasTable } from '../../components/FlotasTable';
import { FlotaForm } from '../../components/FlotaForm';
import { FlotaDetalleModal } from '../../components/FlotaDetalleModal';
import { AsignarRepartidoresModal } from '../../components/AsignarRepartidoresModal';
import type { Flota, FlotaInput } from '../../types/flota';
import './FlotasList.css';

/**
 * Page that lists fleets and allows admins to create, edit and delete
 * them, inspect their vehicles and drivers, and reassign drivers.
 */
export function FlotasList() {
  const { flotas, isLoading, error, refresh } = useFlotas();
  const { canManageFlotas } = usePermissions();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Flota | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [detalle, setDetalle] = useState<Flota | null>(null);

  const [asignando, setAsignando] = useState<Flota | null>(null);

  const openCreate = () => {
    setEditing(null);
    setActionError(null);
    setIsModalOpen(true);
  };

  const openEdit = (flota: Flota) => {
    setEditing(flota);
    setActionError(null);
    setIsModalOpen(true);
  };

  const openDetail = (flota: Flota) => {
    setDetalle(flota);
  };

  const openAsignar = (flota: Flota) => {
    setAsignando(flota);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setEditing(null);
    setActionError(null);
  };

  const closeDetail = () => {
    setDetalle(null);
  };

  const closeAsignar = () => {
    setAsignando(null);
  };

  const handleSubmit = async (data: FlotaInput) => {
    setIsSubmitting(true);
    setActionError(null);

    try {
      if (editing) {
        await flotasService.update(editing.id, data);
      } else {
        await flotasService.create(data);
      }

      setIsModalOpen(false);
      setEditing(null);
      refresh();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Error al guardar la flota',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (flota: Flota) => {
    const confirmed = window.confirm(
      `¿Eliminar la flota "${flota.nombre}"?`,
    );
    if (!confirmed) return;

    setActionError(null);

    try {
      await flotasService.remove(flota.id);
      refresh();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Error al eliminar la flota',
      );
    }
  };

  return (
    <div className="flotas-list">
      <header className="flotas-list-header">
        <div>
          <h1>Flotas</h1>
          <p className="flotas-list-subtitle">
            {flotas.length} flotas registradas
          </p>
        </div>

        {canManageFlotas && (
          <button
            className="flotas-list-new"
            type="button"
            onClick={openCreate}
          >
            <Layers size={16} />
            <span>Nueva flota</span>
          </button>
        )}
      </header>

      {!isLoading && error && (
        <div className="flotas-list-error">
          <span>{error}</span>
          <button
            className="flotas-list-retry"
            type="button"
            onClick={refresh}
          >
            Reintentar
          </button>
        </div>
      )}

      {actionError && (
        <div className="flotas-list-error">
          <span>{actionError}</span>
        </div>
      )}

      {isLoading && (
        <div className="flotas-list-status">Cargando flotas...</div>
      )}

      {!isLoading && !error && (
        <FlotasTable
          flotas={flotas}
          canManage={canManageFlotas}
          onDetail={openDetail}
          onAsignar={openAsignar}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
      )}

      <Modal
        isOpen={isModalOpen}
        title={editing ? 'Editar flota' : 'Nueva flota'}
        onClose={closeModal}
      >
        <FlotaForm
          key={editing?.id ?? 'new'}
          initial={editing ?? undefined}
          onSubmit={handleSubmit}
          onCancel={closeModal}
          isSubmitting={isSubmitting}
        />
      </Modal>

      {detalle && (
        <FlotaDetalleModal
          flota={detalle}
          isOpen
          onClose={closeDetail}
        />
      )}

      {asignando && (
        <AsignarRepartidoresModal
          flota={asignando}
          isOpen
          onClose={closeAsignar}
          onReassigned={refresh}
        />
      )}
    </div>
  );
}
