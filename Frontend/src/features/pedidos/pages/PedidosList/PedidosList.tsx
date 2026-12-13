import { useEffect, useRef, useState } from 'react';
import { Package } from 'lucide-react';
import { ApiError } from '../../../../lib/apiClient';
import { useAuth } from '../../../auth/context/AuthContext';
import { usePermissions } from '../../../../hooks/usePermissions';
import { usePedidos } from '../../hooks/usePedidos';
import {
  DuplicatePedidoError,
  pedidosService,
} from '../../services/pedidosService';
import { PedidoFiltersBar } from '../../components/PedidoFiltersBar';
import { PedidosTable } from '../../components/PedidosTable';
import { Pagination } from '../../components/Pagination';
import { Modal } from '../../../../components/common/Modal';
import { PedidoForm } from '../../components/PedidoForm';
import type { Pedido, PedidoCreateInput } from '../../types/pedido';
import './PedidosList.css';

/**
 * Converts an ISO date to the local value expected by a datetime-local input.
 */
function toLocalInputValue(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Error shown inside the create/edit modal. */
interface FormError {
  titulo: string;
  mensaje: string;
}

/**
 * Page that lists delivery orders with filters, sorting, pagination
 * and a modal form for creating new orders.
 */
export function PedidosList() {
  const { user } = useAuth();
  const { canCreatePedido } = usePermissions();
  const {
    pedidos,
    total,
    isLoading,
    error,
    filters,
    setFilters,
    sortKey,
    sortDirection,
    toggleSort,
    page,
    totalPages,
    setPage,
    refresh,
  } = usePedidos();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState<FormError | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingPedido, setEditingPedido] = useState<Pedido | null>(null);
  const [pedidoAEliminar, setPedidoAEliminar] = useState<Pedido | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const formErrorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!createError) return;

    const node = formErrorRef.current;
    if (!node) return;

    node.focus();
    node.scrollIntoView?.({ block: 'nearest' });
  }, [createError]);

  const isAdmin = user?.role === 'admin';

  const canModify = (pedido: Pedido) =>
    isAdmin || (!!user && String(pedido.idCoordinador) === user.id);

  const openModal = () => {
    setCreateError(null);
    setEditingPedido(null);
    setIsModalOpen(true);
  };

  const openEditModal = (pedido: Pedido) => {
    setCreateError(null);
    setEditingPedido(pedido);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setCreateError(null);
    setEditingPedido(null);
    setIsModalOpen(false);
  };

  const handleCreate = async (data: PedidoCreateInput) => {
    setIsSubmitting(true);
    setCreateError(null);
    try {
      await pedidosService.create(data);
      closeModal();
      refresh();
    } catch (err) {
      console.error('[PedidosList] Error al crear el pedido', err);
      const esDuplicado =
        err instanceof DuplicatePedidoError ||
        (err instanceof ApiError && err.status === 409);
      setCreateError({
        titulo: esDuplicado
          ? 'Pedido duplicado'
          : 'No se pudo crear el pedido',
        mensaje:
          err instanceof Error ? err.message : 'No se pudo crear el pedido.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (data: PedidoCreateInput) => {
    if (!editingPedido) return;

    setIsSubmitting(true);
    setCreateError(null);
    try {
      await pedidosService.update(editingPedido.id, data);
      closeModal();
      refresh();
    } catch (err) {
      console.error('[PedidosList] Error al actualizar el pedido', err);
      const esDuplicado =
        err instanceof DuplicatePedidoError ||
        (err instanceof ApiError && err.status === 409);
      setCreateError({
        titulo: esDuplicado
          ? 'Pedido duplicado'
          : 'No se pudo actualizar el pedido',
        mensaje:
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar el pedido.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (pedido: Pedido) => {
    setActionError(null);
    setPedidoAEliminar(pedido);
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setPedidoAEliminar(null);
  };

  const confirmDelete = async () => {
    if (!pedidoAEliminar || isDeleting) return;

    setIsDeleting(true);
    setActionError(null);
    try {
      await pedidosService.delete(pedidoAEliminar.id);
      setPedidoAEliminar(null);
      refresh();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'No se pudo eliminar el pedido';
      console.error('[PedidosList] Error al eliminar el pedido', err);
      setActionError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="pedidos-list">
      <header className="pedidos-list-header">
        <div>
          <h1 className="page-title">Pedidos</h1>
          <p className="page-subtitle">{total} pedidos en total</p>
        </div>
        {canCreatePedido && (
          <button className="btn-primary" type="button" onClick={openModal}>
            <Package size={16} />
            <span>Nuevo pedido</span>
          </button>
        )}
      </header>

      <PedidoFiltersBar filters={filters} onChange={setFilters} />

      {actionError && <div className="alert-error">{actionError}</div>}
      {isLoading && <div className="page-loading">Cargando pedidos...</div>}
      {error && <div className="alert-error">{error}</div>}

      {!isLoading && !error && (
        <>
          <PedidosTable
            pedidos={pedidos}
            sortKey={sortKey}
            sortDirection={sortDirection}
            onSort={toggleSort}
            onEdit={openEditModal}
            onDelete={handleDelete}
            canModify={canModify}
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        isOpen={isModalOpen}
        title={editingPedido ? 'Editar pedido' : 'Nuevo pedido'}
        onClose={closeModal}
      >
        {createError && (
          <div
            ref={formErrorRef}
            className="alert-error"
            role="alert"
            tabIndex={-1}
          >
            <strong className="alert-error-title">
              {createError.titulo}
            </strong>
            <p className="alert-error-message">{createError.mensaje}</p>
          </div>
        )}
        <PedidoForm
          key={editingPedido?.id ?? 'new'}
          onSubmit={editingPedido ? handleUpdate : handleCreate}
          onCancel={closeModal}
          isSubmitting={isSubmitting}
          submitLabel={editingPedido ? 'Guardar cambios' : 'Crear pedido'}
          initialData={
            editingPedido
              ? {
                  destinatario: editingPedido.destinatario,
                  direccion: editingPedido.direccion,
                  centroId: String(editingPedido.centroId),
                  zonaId: String(editingPedido.zonaId),
                  tipoEntrega: editingPedido.tipoEntrega,
                  prioridad: editingPedido.prioridad,
                  fechaPrevista: toLocalInputValue(
                    editingPedido.fechaPrevista,
                  ),
                }
              : undefined
          }
        />
      </Modal>

      <Modal
        isOpen={pedidoAEliminar !== null}
        title="Eliminar pedido"
        onClose={closeDeleteModal}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={closeDeleteModal}
              disabled={isDeleting}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </button>
          </>
        }
      >
        {actionError && <div className="alert-error">{actionError}</div>}
        <p>
          ¿Eliminar el pedido <strong>{pedidoAEliminar?.id}</strong> de{' '}
          <strong>{pedidoAEliminar?.destinatario}</strong>?
        </p>
      </Modal>
    </div>
  );
}
