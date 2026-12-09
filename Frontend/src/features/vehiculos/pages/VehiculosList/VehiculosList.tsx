import { useState } from 'react';
import { Truck } from 'lucide-react';
import { useVehiculos } from '../../hooks/useVehiculos';
import { vehiculosService } from '../../services/vehiculosService';
import { usePermissions } from '../../../../hooks/usePermissions';
import { Modal } from '../../../../components/common/Modal';
import { ApiError } from '../../../../lib/apiClient';
import { VehiculosTable } from '../../components/VehiculosTable';
import { VehiculoForm } from '../../components/VehiculoForm';
import type { Vehiculo, VehiculoInput } from '../../types/vehiculo';
import './VehiculosList.css';

/**
 * Page that lists vehicles and allows admins to create, edit and delete
 * them.
 */
export function VehiculosList() {
  const { vehiculos, isLoading, error, refresh } = useVehiculos();
  const { canManageVehiculos } = usePermissions();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vehiculo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setActionError(null);
    setIsModalOpen(true);
  };

  const openEdit = (vehiculo: Vehiculo) => {
    setEditing(vehiculo);
    setActionError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setEditing(null);
    setActionError(null);
  };

  const handleSubmit = async (data: VehiculoInput) => {
    setIsSubmitting(true);
    setActionError(null);

    try {
      if (editing) {
        await vehiculosService.update(editing.id, data);
      } else {
        await vehiculosService.create(data);
      }

      setIsModalOpen(false);
      setEditing(null);
      refresh();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Error al guardar el vehículo',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (vehiculo: Vehiculo) => {
    const confirmed = window.confirm(
      `¿Eliminar el vehículo ${vehiculo.id} de la flota "${vehiculo.flota.nombre}"?`,
    );
    if (!confirmed) return;

    setActionError(null);

    try {
      await vehiculosService.remove(vehiculo.id);
      refresh();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Error al eliminar el vehículo',
      );
    }
  };

  return (
    <div className="vehiculos-list">
      <header className="vehiculos-list-header">
        <div>
          <h1>Vehículos</h1>
          <p className="vehiculos-list-subtitle">
            {vehiculos.length} vehículos registrados
          </p>
        </div>

        {canManageVehiculos && (
          <button
            className="vehiculos-list-new"
            type="button"
            onClick={openCreate}
          >
            <Truck size={16} />
            <span>Nuevo vehículo</span>
          </button>
        )}
      </header>

      {!isLoading && error && (
        <div className="vehiculos-list-error">
          <span>{error}</span>
          <button
            className="vehiculos-list-retry"
            type="button"
            onClick={refresh}
          >
            Reintentar
          </button>
        </div>
      )}

      {actionError && (
        <div className="vehiculos-list-error">
          <span>{actionError}</span>
        </div>
      )}

      {isLoading && (
        <div className="vehiculos-list-status">Cargando vehículos...</div>
      )}

      {!isLoading && !error && (
        <VehiculosTable
          vehiculos={vehiculos}
          canManage={canManageVehiculos}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
      )}

      <Modal
        isOpen={isModalOpen}
        title={editing ? 'Editar vehículo' : 'Nuevo vehículo'}
        onClose={closeModal}
      >
        <VehiculoForm
          key={editing?.id ?? 'new'}
          initial={editing ?? undefined}
          onSubmit={handleSubmit}
          onCancel={closeModal}
          isSubmitting={isSubmitting}
        />
      </Modal>
    </div>
  );
}
