import { useState, useEffect, type FormEvent } from 'react';
import { Pencil, Route, Settings2, Trash2, Truck, UserPlus } from 'lucide-react';
import { ApiError } from '../../../../lib/apiClient';
import { Modal } from '../../../../components/common/Modal';
import { useAuth } from '../../../auth/context/AuthContext';
import { usePermissions } from '../../../../hooks/usePermissions';
import { rutasService } from '../../services/rutasService';
import { AsignarRutaForm } from '../../components/AsignarRutaForm';
import { useVehiculos } from '../../../vehiculos/hooks/useVehiculos';
import type { Pedido } from '../../../pedidos/types/pedido';
import type { EstadoRuta, Ruta } from '../../types/ruta';
import './RutasList.css';

const ESTADOS_RUTA: EstadoRuta[] = ['Pendiente', 'En_Curso', 'Terminada'];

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

/**
 * Page for generating and managing delivery routes.
 *
 * Coordinators can select available orders and generate a route. Every role
 * can see the routes visible to it, while administrators and the validating
 * supervisor receive edit and delete actions.
 */
export function RutasList() {
  const { user } = useAuth();
  const { canAssignRuta, canGenerateRuta } = usePermissions();
  const {
    vehiculos,
    isLoading: isLoadingVehiculos,
    error: vehiculosError,
  } = useVehiculos(canGenerateRuta);
  const role = user?.role;

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedVehiculoId, setSelectedVehiculoId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingRutas, setIsLoadingRutas] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [routesError, setRoutesError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingRuta, setEditingRuta] = useState<Ruta | null>(null);
  const [assigningRuta, setAssigningRuta] = useState<Ruta | null>(null);
  const [editFecha, setEditFecha] = useState('');
  const [editEstado, setEditEstado] = useState<EstadoRuta>('Pendiente');
  const [rutaAEliminar, setRutaAEliminar] = useState<Ruta | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!canGenerateRuta) return;

    let cancelled = false;

    const fetchPedidos = async () => {
      try {
        const data = await rutasService.getPedidosDisponibles();
        if (!cancelled) setPedidos(data);
      } catch (error) {
        console.error('[RutasList] Error cargando pedidos', error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchPedidos();
    return () => {
      cancelled = true;
    };
  }, [canGenerateRuta]);

  useEffect(() => {
    if (!role) return;

    let cancelled = false;

    const fetchRutas = async () => {
      setIsLoadingRutas(true);
      setRoutesError(null);
      try {
        const data =
          role === 'repartidor'
            ? await rutasService.getMisRutas()
            : await rutasService.getAll();
        if (!cancelled) setRutas(data);
      } catch (error) {
        if (!cancelled) {
          setRoutesError(
            error instanceof ApiError
              ? error.message
              : 'Error al cargar las rutas',
          );
        }
      } finally {
        if (!cancelled) setIsLoadingRutas(false);
      }
    };

    fetchRutas();
    return () => {
      cancelled = true;
    };
  }, [role, reloadKey]);

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id],
    );
  };

  const selectAll = () => setSelectedIds(pedidos.map((pedido) => pedido.id));
  const deselectAll = () => setSelectedIds([]);

  const selectCritical = () => {
    const critical = pedidos
      .filter((pedido) => pedido.prioridad === 'urgente')
      .map((pedido) => pedido.id);
    setSelectedIds(critical);
  };

  const selectedVehiculo = vehiculos.find(
    (vehiculo) => vehiculo.id === Number(selectedVehiculoId),
  );

  const excedeCapacidad =
    selectedVehiculo !== undefined &&
    selectedIds.length > selectedVehiculo.capacidad;

  const handleGenerateRuta = async () => {
    if (
      !user ||
      selectedIds.length === 0 ||
      !selectedVehiculo ||
      excedeCapacidad
    ) {
      return;
    }

    setIsGenerating(true);
    setActionError(null);
    try {
      const fechaRealizacion = new Date(
        Date.now() + 60 * 60 * 1000,
      ).toISOString();
      await rutasService.generateRuta(
        selectedIds,
        fechaRealizacion,
        Number(user.id),
        selectedVehiculo.id,
      );
      setSelectedIds([]);
      setReloadKey((key) => key + 1);
      window.alert('Ruta generada correctamente.');
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Error al generar la ruta';
      console.error('[RutasList] Error al generar la ruta', error);
      setActionError(message);
      window.alert(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const canModifyRuta = (ruta: Ruta) =>
    role === 'admin' ||
    (role === 'supervisor' &&
      ruta.validada?.idSupervisor === Number(user?.id));

  const openEditRuta = (ruta: Ruta) => {
    setEditingRuta(ruta);
    setEditFecha(toLocalInputValue(ruta.fechaRealizacion));
    setEditEstado(ruta.estado);
    setActionError(null);
  };

  const closeEditRuta = () => {
    setEditingRuta(null);
    setEditFecha('');
  };

  const openAssignRuta = (ruta: Ruta) => {
    setAssigningRuta(ruta);
  };

  const closeAssignRuta = () => {
    setAssigningRuta(null);
  };

  const handleAssignedRuta = () => {
    closeAssignRuta();
    setReloadKey((key) => key + 1);
  };

  const handleUpdateRuta = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingRuta) return;

    setIsSaving(true);
    setActionError(null);
    try {
      await rutasService.update(editingRuta.id, {
        fechaRealizacion: new Date(editFecha).toISOString(),
        estado: editEstado,
      });
      closeEditRuta();
      setReloadKey((key) => key + 1);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Error al actualizar la ruta';
      console.error('[RutasList] Error al actualizar la ruta', error);
      setActionError(message);
      window.alert(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRuta = (ruta: Ruta) => {
    if (ruta.estado !== 'Pendiente') {
      setActionError(
        `No se puede eliminar la ruta porque su estado es "${ruta.estado}".`,
      );
      window.alert(
        `No se puede eliminar la ruta porque su estado es "${ruta.estado}".`,
      );
      return;
    }
    setRutaAEliminar(ruta);
  };

  const confirmarEliminacion = async () => {
    if (!rutaAEliminar) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await rutasService.remove(rutaAEliminar.id);
      setRutaAEliminar(null);
      setReloadKey((key) => key + 1);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Error al eliminar la ruta';
      console.error('[RutasList] Error al eliminar la ruta', error);
      setActionError(message);
      window.alert(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="rutas-container">
      <div className="rutas-header">
        <div>
          <h1 className="page-title">
            {canGenerateRuta ? 'Generación de Rutas' : 'Rutas'}
          </h1>
          <p className="page-subtitle">
            {canGenerateRuta
              ? 'Selecciona los pedidos para generar una ruta optimizada.'
              : 'Consulta las rutas que tienes disponibles.'}
          </p>
        </div>
        {canGenerateRuta && (
          <button
            className="btn-primary"
            disabled={
              selectedIds.length === 0 ||
              !selectedVehiculo ||
              excedeCapacidad ||
              isGenerating
            }
            onClick={handleGenerateRuta}
          >
            <Route size={18} />
            {isGenerating
              ? 'Generando...'
              : `Generar Ruta (${selectedIds.length})`}
          </button>
        )}
      </div>

      {actionError && <div className="alert-error">{actionError}</div>}

      {canGenerateRuta && (
        <div className="rutas-grid">
          <section
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div
              className="ruta-card"
              style={{
                padding: '0.75rem',
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
              }}
            >
              <button
                onClick={selectAll}
                className="btn-secondary"
                style={{ padding: '4px 8px', fontSize: '12px' }}
              >
                Seleccionar Todos
              </button>
              <button
                onClick={selectCritical}
                className="btn-secondary"
                style={{
                  padding: '4px 8px',
                  fontSize: '12px',
                  color: 'var(--color-alert)',
                }}
              >
                Solo Críticos
              </button>
              <button
                onClick={deselectAll}
                className="btn-secondary"
                style={{ padding: '4px 8px', fontSize: '12px' }}
              >
                Deseleccionar
              </button>
              <span
                style={{
                  marginLeft: 'auto',
                  fontSize: '12px',
                  color: 'var(--color-text-muted)',
                }}
              >
                Mostrando <strong>{pedidos.length}</strong> pedidos
              </span>
            </div>

            <div className="ruta-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '1rem',
                  borderBottom: '1px solid var(--color-border)',
                  background: 'var(--color-surface-low)',
                }}
              >
                <h2 style={{ fontSize: '16px', fontWeight: '600', margin: 0 }}>
                  Pedidos Disponibles
                </h2>
              </div>

              {isLoading ? (
                <div className="page-loading">Cargando pedidos...</div>
              ) : pedidos.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center' }}>
                  No hay pedidos en la base de datos.
                </div>
              ) : (
                <table className="pedidos-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}></th>
                      <th>ID / Zona</th>
                      <th>Tipo</th>
                      <th>Prioridad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidos.map((pedido) => (
                      <tr
                        key={pedido.id}
                        style={{
                          backgroundColor: selectedIds.includes(pedido.id)
                            ? 'var(--color-surface-low)'
                            : 'transparent',
                        }}
                      >
                        <td>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(pedido.id)}
                            onChange={() => toggleSelection(pedido.id)}
                          />
                        </td>
                        <td>
                          <strong
                            style={{ color: 'var(--color-primary-dark)' }}
                          >
                            #PED-{pedido.id}
                          </strong>
                          <br />
                          <span
                            style={{
                              fontSize: '11px',
                              color: 'var(--color-text-muted)',
                            }}
                          >
                            {pedido.zonaId}
                          </span>
                        </td>
                        <td>{pedido.tipoEntrega}</td>
                        <td>
                          <span
                            className={
                              pedido.prioridad === 'urgente'
                                ? 'badge badge--urgente'
                                : 'badge badge--baja'
                            }
                          >
                            {pedido.prioridad.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <section
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div className="ruta-card">
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  margin: '0 0 1rem 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Settings2 size={18} /> Resumen de Selección
              </h3>

              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
              >
                <div
                  style={{
                    background: 'var(--color-surface-low)',
                    padding: '1rem',
                    borderRadius: '8px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--color-text-muted)',
                      marginBottom: '4px',
                    }}
                  >
                    Pedidos seleccionados
                  </div>
                  <div
                    style={{
                      fontSize: '24px',
                      fontWeight: 'bold',
                      color: 'var(--color-primary-dark)',
                    }}
                  >
                    {selectedIds.length}
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--color-surface-low)',
                    padding: '1rem',
                    borderRadius: '8px',
                  }}
                >
                  <label
                    htmlFor="ruta-vehiculo"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12px',
                      color: 'var(--color-text-muted)',
                      marginBottom: '8px',
                    }}
                  >
                    <Truck size={16} /> Vehículo
                  </label>

                  {isLoadingVehiculos ? (
                    <div style={{ fontSize: '13px' }}>
                      Cargando vehículos...
                    </div>
                  ) : vehiculosError ? (
                    <div className="alert-error">{vehiculosError}</div>
                  ) : vehiculos.length === 0 ? (
                    <div
                      style={{
                        fontSize: '13px',
                        color: 'var(--color-text-muted)',
                      }}
                    >
                      No hay vehículos registrados. Un administrador debe crear
                      uno.
                    </div>
                  ) : (
                    <>
                      <select
                        id="ruta-vehiculo"
                        value={selectedVehiculoId}
                        onChange={(event) =>
                          setSelectedVehiculoId(event.target.value)
                        }
                        disabled={isGenerating}
                        style={{
                          width: '100%',
                          padding: '8px',
                          borderRadius: '6px',
                          border: '1px solid var(--color-border)',
                          background: 'var(--color-surface)',
                          color: 'var(--color-text-main)',
                        }}
                      >
                        <option value="">Selecciona un vehículo</option>
                        {vehiculos.map((vehiculo) => (
                          <option key={vehiculo.id} value={vehiculo.id}>
                            {`Vehículo #${vehiculo.id} · ${vehiculo.flota.nombre} · ${vehiculo.capacidad} pedidos`}
                          </option>
                        ))}
                      </select>

                      {selectedVehiculo && (
                        <div
                          style={{
                            marginTop: '0.5rem',
                            fontSize: '12px',
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          Capacidad del vehículo:{' '}
                          {selectedVehiculo.capacidad} pedidos.
                        </div>
                      )}

                      {excedeCapacidad && (
                        <div
                          style={{
                            marginTop: '0.5rem',
                            fontSize: '12px',
                            color: 'var(--color-alert)',
                          }}
                        >
                          La ruta tiene {selectedIds.length} pedidos y el
                          vehículo admite {selectedVehiculo?.capacidad}. Reduce
                          la selección o elige otro vehículo.
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      <section className="rutas-registradas">
        <header className="rutas-section-header">
          <h2 className="rutas-section-title">Rutas registradas</h2>
          <span className="rutas-count">{rutas.length}</span>
        </header>

        {isLoadingRutas ? (
          <div className="page-loading">Cargando rutas...</div>
        ) : routesError ? (
          <div className="alert-error">{routesError}</div>
        ) : rutas.length === 0 ? (
          <div className="table-empty">
            No hay rutas disponibles para tu usuario.
          </div>
        ) : (
          <div className="rutas-cards">
            {rutas.map((ruta) => (
              <article className="ruta-item" key={ruta.id}>
                <div className="ruta-item-head">
                  <strong>Ruta #{ruta.id}</strong>
                  <span
                    className={`badge badge--ruta-${ruta.estado.toLowerCase()}`}
                  >
                    {ruta.estado.replace('_', ' ')}
                  </span>
                </div>

                <dl className="ruta-item-meta">
                  <div>
                    <dt>Fecha</dt>
                    <dd>
                      {new Date(ruta.fechaRealizacion).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt>Pedidos</dt>
                    <dd>{ruta.cantidadTotalPedidos}</dd>
                  </div>
                  <div>
                    <dt>Zonas</dt>
                    <dd>{ruta.zonasCubiertas.length}</dd>
                  </div>
                </dl>

                {(canAssignRuta || canModifyRuta(ruta)) && (
                  <div className="ruta-item-actions">
                    {canAssignRuta &&
                      ruta.estado === 'Pendiente' &&
                      !ruta.asignada && (
                        <button
                          type="button"
                          className="btn-icon"
                          title="Asignar ruta"
                          aria-label={`Asignar ruta ${ruta.id}`}
                          onClick={() => openAssignRuta(ruta)}
                        >
                          <UserPlus size={15} />
                        </button>
                      )}
                    {canModifyRuta(ruta) && (
                      <button
                        type="button"
                        className="btn-icon"
                        title="Editar ruta"
                        aria-label={`Editar ruta ${ruta.id}`}
                        onClick={() => openEditRuta(ruta)}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                    {canModifyRuta(ruta) && (
                      <button
                        type="button"
                        className="btn-secondary"
                        title="Eliminar ruta"
                        aria-label={`Eliminar ruta ${ruta.id}`}
                        disabled={ruta.estado !== 'Pendiente'}
                        onClick={() => handleDeleteRuta(ruta)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <Modal
        isOpen={assigningRuta !== null}
        title={`Asignar ruta #${assigningRuta?.id ?? ''}`}
        onClose={closeAssignRuta}
      >
        {assigningRuta && (
          <AsignarRutaForm
            ruta={assigningRuta}
            onAssigned={handleAssignedRuta}
            onCancel={closeAssignRuta}
          />
        )}
      </Modal>

      <Modal
        isOpen={editingRuta !== null}
        title={`Editar ruta #${editingRuta?.id ?? ''}`}
        onClose={closeEditRuta}
      >
        <form className="ruta-edit-form" onSubmit={handleUpdateRuta}>
          <div className="form-group">
            <label htmlFor="ruta-fecha">Fecha de realización</label>
            <input
              id="ruta-fecha"
              type="datetime-local"
              value={editFecha}
              onChange={(event) => setEditFecha(event.target.value)}
              disabled={isSaving}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="ruta-estado">Estado</label>
            <select
              id="ruta-estado"
              value={editEstado}
              onChange={(event) =>
                setEditEstado(event.target.value as EstadoRuta)
              }
              disabled={isSaving}
            >
              {ESTADOS_RUTA.map((estado) => (
                <option key={estado} value={estado}>
                  {estado.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="pedido-form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={closeEditRuta}
              disabled={isSaving}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={rutaAEliminar !== null}
        title={`Eliminar ruta #${rutaAEliminar?.id ?? ''}`}
        onClose={() => setRutaAEliminar(null)}
      >
        <div className="modal-body">
          <p>
            ¿Está seguro de que desea eliminar esta ruta? Esta acción no se
            puede deshacer.
          </p>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={() => setRutaAEliminar(null)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={isDeleting}
            onClick={confirmarEliminacion}
          >
            {isDeleting ? 'Eliminando...' : 'Eliminar'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
