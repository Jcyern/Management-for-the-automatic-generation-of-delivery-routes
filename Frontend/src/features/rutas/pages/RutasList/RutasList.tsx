import { useState, useEffect, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  EyeOff,
  Map as MapaIcon,
  Pencil,
  Play,
  Route,
  Settings2,
  SlidersHorizontal,
  Trash2,
  Truck,
  UserPlus,
} from 'lucide-react';
import { ApiError } from '../../../../lib/apiClient';
import { Modal } from '../../../../components/common/Modal';
import { useAuth } from '../../../auth/context/AuthContext';
import { usePermissions } from '../../../../hooks/usePermissions';
import { useCentrosPedido } from '../../../pedidos/hooks/useCentrosPedido';
import { rutasService } from '../../services/rutasService';
import { AsignarRutaForm } from '../../components/AsignarRutaForm';
import { EjecutarRutaModal } from '../../components/EjecutarRutaModal';
import { MapaRuta } from '../../components/MapaRuta';
import { IniciarRutaForm } from '../../components/IniciarRutaForm';
import { ValidarRutaModal } from '../../components/ValidarRutaModal';
import { NotificacionRutaRechazada } from '../../components/NotificacionRutaRechazada';
import { SolicitarCambioRutaModal } from '../../components/SolicitarCambioRutaModal';
import { useVehiculos } from '../../../vehiculos/hooks/useVehiculos';
import { useZonas } from '../../../zonas/hooks/useZonas';
import type { Pedido } from '../../../pedidos/types/pedido';
import type { EstadoRuta, Ruta, RutaCentroResumen } from '../../types/ruta';
import { obtenerEstadoVisualRuta } from '../../utils/estadoRuta';
import {
  aplicarSolicitudCambioAValores,
  describirCriteriosSolicitados,
  parsearSolicitudCambio,
} from '../../utils/solicitudCambio';
import {
  coincideFiltroDisponibilidad,
  obtenerDisponibilidadPedido,
  pedidoDisponibleParaRuta,
  type FiltroDisponibilidadPedido,
} from '../../utils/disponibilidadPedido';
import {
  clearIgnoredRouteIds,
  dismissRejection,
  getDismissedRejectionIds,
  getIgnoredRouteIds,
  ignoreRoute,
  rejectionNotificationKey,
} from '../../utils/routePreferences';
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

function obtenerCentrosRuta(ruta: Ruta): Array<{
  id: number;
  nombre?: string;
}> {
  const centros = new Map<number, { id: number; nombre?: string }>();

  for (const zona of ruta.zonasCubiertas) {
    for (const centro of zona.centros ?? []) {
      centros.set(centro.id, centro);
    }
  }

  for (const pedido of ruta.pedidos) {
    if (!centros.has(pedido.idCentro)) {
      centros.set(pedido.idCentro, { id: pedido.idCentro });
    }
  }

  return [...centros.values()].sort((a, b) =>
    (a.nombre ?? '').localeCompare(b.nombre ?? ''),
  );
}

function rutaPerteneceAlCentro(ruta: Ruta, centroId: number): boolean {
  return (
    ruta.pedidos.some((pedido) => pedido.idCentro === centroId) ||
    ruta.zonasCubiertas.some((zona) =>
      zona.centros?.some((centro) => centro.id === centroId),
    )
  );
}

/**
 * Finds the distribution center that acts as the route origin.
 *
 * The first stop's order carries the center id; if the route has no stops yet,
 * the order summaries are used as fallback.
 */
function obtenerCentroRuta(ruta: Ruta): RutaCentroResumen | null {
  const centros = ruta.zonasCubiertas.flatMap((zona) => zona.centros ?? []);
  const idCentro =
    ruta.paradas?.[0]?.pedidoAsociados[0]?.idCentro ??
    ruta.pedidos[0]?.idCentro;

  return centros.find((centro) => centro.id === idCentro) ?? centros[0] ?? null;
}

/**
 * Page for generating and managing delivery routes.
 *
 * Coordinators can select available orders and generate a route. Every role
 * can see the routes visible to it. Supervisors validate or dismiss routes,
 * while administrators and coordinators with a rejected route receive delete
 * actions.
 */
export function RutasList() {
  const { user } = useAuth();
  const { canAssignRuta, canGenerateRuta, canValidateRuta } = usePermissions();
  const { centros } = useCentrosPedido('visible');
  const {
    vehiculos,
    isLoading: isLoadingVehiculos,
    error: vehiculosError,
  } = useVehiculos(canGenerateRuta);
  const { zonas, isLoading: isLoadingZonas, error: zonasError } = useZonas();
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
  const [pedidosReloadKey, setPedidosReloadKey] = useState(0);
  const [editingRuta, setEditingRuta] = useState<Ruta | null>(null);
  const [assigningRuta, setAssigningRuta] = useState<Ruta | null>(null);
  const [startingRuta, setStartingRuta] = useState<Ruta | null>(null);
  const [executingRuta, setExecutingRuta] = useState<Ruta | null>(null);
  const [validatingRuta, setValidatingRuta] = useState<Ruta | null>(null);
  const [mapaAbierto, setMapaAbierto] = useState<Ruta | null>(null);
  const [mapaDetalle, setMapaDetalle] = useState<Ruta | null>(null);
  const [mapaGeometria, setMapaGeometria] = useState<[number, number][] | null>(
    null,
  );
  const [isLoadingMapa, setIsLoadingMapa] = useState(false);
  const [mapaError, setMapaError] = useState<string | null>(null);
  const [requestingRuta, setRequestingRuta] = useState<Ruta | null>(null);
  const [editFecha, setEditFecha] = useState('');
  const [editEstado, setEditEstado] = useState<EstadoRuta>('Pendiente');
  const [editProporcion, setEditProporcion] = useState('');
  const [editCantidad, setEditCantidad] = useState('');
  const [editZonas, setEditZonas] = useState<number[]>([]);
  const [rutaAEliminar, setRutaAEliminar] = useState<Ruta | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPendingOnly, setShowPendingOnly] = useState(false);
  const [centroFiltro, setCentroFiltro] = useState<number | undefined>(
    undefined,
  );
  const [centroPedidosFiltro, setCentroPedidosFiltro] = useState<
    number | undefined
  >(undefined);
  const [filtroDisponibilidadPedido, setFiltroDisponibilidadPedido] =
    useState<FiltroDisponibilidadPedido>('todos');
  const userId = user?.id ? Number(user.id) : null;
  const [ignoredRouteIds, setIgnoredRouteIds] = useState<Set<number>>(() =>
    getIgnoredRouteIds(userId),
  );
  const [dismissedRejectionIds, setDismissedRejectionIds] = useState<
    Set<string>
  >(() => getDismissedRejectionIds(userId));
  const [preferencesUserId, setPreferencesUserId] = useState<number | null>(
    userId,
  );

  if (preferencesUserId !== userId) {
    setPreferencesUserId(userId);
    setIgnoredRouteIds(getIgnoredRouteIds(userId));
    setDismissedRejectionIds(getDismissedRejectionIds(userId));
  }

  useEffect(() => {
    if (!canGenerateRuta) return;

    let cancelled = false;

    const fetchPedidos = async () => {
      setIsLoading(true);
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
  }, [canGenerateRuta, pedidosReloadKey]);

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

  const pedidosFiltrados = pedidos.filter((pedido) => {
    const coincideCentro =
      centroPedidosFiltro === undefined ||
      pedido.centroId === centroPedidosFiltro;
    return (
      coincideCentro &&
      coincideFiltroDisponibilidad(pedido, filtroDisponibilidadPedido)
    );
  });

  const centroSeleccionado =
    selectedIds.length > 0
      ? pedidos.find((pedido) => pedido.id === selectedIds[0])?.centroId
      : undefined;

  const toggleSelection = (id: string) => {
    const pedido = pedidos.find((item) => item.id === id);
    if (!pedido || !pedidoDisponibleParaRuta(pedido)) return;

    if (
      !selectedIds.includes(id) &&
      centroSeleccionado !== undefined &&
      pedido.centroId !== centroSeleccionado
    ) {
      setActionError(
        'Solo puedes generar una ruta con pedidos de un mismo centro.',
      );
      return;
    }

    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id],
    );
  };

  const seleccionarDisponibles = (
    predicado: (pedido: Pedido) => boolean = () => true,
  ) => {
    const disponibles = pedidosFiltrados.filter(
      (pedido) => pedidoDisponibleParaRuta(pedido) && predicado(pedido),
    );
    const centroBase = centroSeleccionado ?? disponibles[0]?.centroId;

    if (centroBase === undefined) {
      setSelectedIds([]);
      return;
    }

    setCentroPedidosFiltro(centroBase);
    setSelectedIds(
      disponibles
        .filter((pedido) => pedido.centroId === centroBase)
        .map((pedido) => pedido.id),
    );
  };

  const selectAll = () => seleccionarDisponibles();
  const deselectAll = () => setSelectedIds([]);

  const selectCritical = () =>
    seleccionarDisponibles((pedido) => pedido.prioridad === 'urgente');

  const handleCentroPedidosChange = (value: string) => {
    setCentroPedidosFiltro(value ? Number(value) : undefined);
    setSelectedIds([]);
  };

  const handleFiltroDisponibilidadChange = (value: string) => {
    setFiltroDisponibilidadPedido(value as FiltroDisponibilidadPedido);
    setSelectedIds([]);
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
    const seleccionados = pedidos.filter((pedido) =>
      selectedIds.includes(pedido.id),
    );
    const centrosSeleccionados = new Set(
      seleccionados.map((pedido) => pedido.centroId),
    );

    if (
      seleccionados.length !== selectedIds.length ||
      seleccionados.some((pedido) => !pedidoDisponibleParaRuta(pedido))
    ) {
      setActionError(
        'La selección contiene pedidos que ya no están disponibles para una nueva ruta.',
      );
      return;
    }

    if (centrosSeleccionados.size > 1) {
      setActionError(
        'Solo puedes generar una ruta con pedidos de un mismo centro.',
      );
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
      setPedidosReloadKey((key) => key + 1);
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

  const esCoordinadorCreadorRechazado = (ruta: Ruta) =>
    role === 'logistico' &&
    userId !== null &&
    ruta.idLogistico === userId &&
    ruta.validada !== null &&
    !ruta.validada.aprobadoRechazado;

  const canModifyRuta = (ruta: Ruta) =>
    role === 'admin' ||
    (role === 'supervisor' &&
      ruta.validada?.idSupervisor === Number(user?.id)) ||
    esCoordinadorCreadorRechazado(ruta);

  const canDeleteRuta = (ruta: Ruta) => canModifyRuta(ruta);

  const esRepartidorAsignado = (ruta: Ruta) =>
    role === 'repartidor' &&
    userId !== null &&
    (ruta.asignada?.idrepartidor === userId ||
      ruta.realizada?.idRepartidor === userId);

  const puedeIniciarRuta = (ruta: Ruta) =>
    esRepartidorAsignado(ruta) &&
    ruta.estado === 'Pendiente' &&
    ruta.validada?.aprobadoRechazado === true;

  const puedeEjecutarRuta = (ruta: Ruta) =>
    esRepartidorAsignado(ruta) &&
    (ruta.estado === 'En_Curso' || ruta.estado === 'Terminada');

  const puedeAsignarRuta = (ruta: Ruta) =>
    canAssignRuta &&
    ruta.estado === 'Pendiente' &&
    !ruta.asignada &&
    (!ruta.validada || ruta.validada.aprobadoRechazado);

  const puedeSolicitarAjuste = (ruta: Ruta) =>
    canValidateRuta &&
    ruta.estado === 'Pendiente' &&
    (!ruta.validada ||
      (!ruta.validada.aprobadoRechazado &&
        ruta.validada.idSupervisor === Number(user?.id)));

  const openEditRuta = (ruta: Ruta) => {
    setEditingRuta(ruta);
    setEditFecha(toLocalInputValue(ruta.fechaRealizacion));
    setEditEstado(ruta.estado);
    setEditProporcion(
      Number.isFinite(ruta.proporcionPedidosTipoEntrega)
        ? String(ruta.proporcionPedidosTipoEntrega)
        : '',
    );
    setEditCantidad(
      Number.isFinite(ruta.cantidadTotalPedidos)
        ? String(ruta.cantidadTotalPedidos)
        : '',
    );
    setEditZonas(ruta.zonasCubiertas.map((zona) => zona.id));
    setActionError(null);
  };

  const openEditRutaConSolicitud = (ruta: Ruta) => {
    openEditRuta(ruta);
    const solicitud = parsearSolicitudCambio(ruta.validada?.observaciones);
    if (!solicitud) return;

    const valores = aplicarSolicitudCambioAValores(solicitud, {
      proporcion: Number.isFinite(ruta.proporcionPedidosTipoEntrega)
        ? String(ruta.proporcionPedidosTipoEntrega)
        : '',
      cantidad: Number.isFinite(ruta.cantidadTotalPedidos)
        ? String(ruta.cantidadTotalPedidos)
        : '',
      zonasIds: ruta.zonasCubiertas.map((zona) => zona.id),
    });

    setEditProporcion(valores.proporcion);
    setEditCantidad(valores.cantidad);
    setEditZonas(valores.zonasIds);
  };

  const closeEditRuta = () => {
    setEditingRuta(null);
    setEditFecha('');
    setEditProporcion('');
    setEditCantidad('');
    setEditZonas([]);
  };

  const toggleEditZona = (idZona: number) => {
    setEditZonas((actuales) =>
      actuales.includes(idZona)
        ? actuales.filter((id) => id !== idZona)
        : [...actuales, idZona],
    );
  };

  const openRequestCambio = (ruta: Ruta) => {
    setRequestingRuta(ruta);
    setActionError(null);
  };

  const closeRequestCambio = () => {
    setRequestingRuta(null);
  };

  const handleRequestedCambio = () => {
    setRequestingRuta(null);
    setReloadKey((key) => key + 1);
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

  const handleStartedRuta = () => {
    setStartingRuta(null);
    setReloadKey((key) => key + 1);
  };

  const handleRouteUpdated = (actualizada: Ruta) => {
    setExecutingRuta(actualizada);
    setRutas((prev) =>
      prev.map((ruta) => (ruta.id === actualizada.id ? actualizada : ruta)),
    );
  };

  const openValidarRuta = (ruta: Ruta) => {
    setValidatingRuta(ruta);
    setActionError(null);
  };

  const closeValidarRuta = () => {
    setValidatingRuta(null);
  };

  /**
   * Loads the route detail (the list endpoint does not include stops) and
   * opens the map modal.
   */
  const openMapaRuta = async (ruta: Ruta) => {
    setMapaAbierto(ruta);
    setMapaDetalle(null);
    setMapaGeometria(null);
    setMapaError(null);
    setIsLoadingMapa(true);
    try {
      const [detalle, geometria] = await Promise.all([
        rutasService.getById(ruta.id),
        rutasService.getGeometria(ruta.id).catch(() => null),
      ]);
      setMapaDetalle(detalle);
      setMapaGeometria(geometria?.geometria ?? null);
    } catch (error) {
      setMapaError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo cargar el recorrido de la ruta',
      );
    } finally {
      setIsLoadingMapa(false);
    }
  };

  const closeMapaRuta = () => {
    setMapaAbierto(null);
    setMapaDetalle(null);
    setMapaGeometria(null);
  };

  const handleValidatedRuta = (aprobado: boolean) => {
    closeValidarRuta();
    setReloadKey((key) => key + 1);
    if (!aprobado) {
      window.alert(
        'Ruta rechazada. El coordinador creador recibirá la notificación con las observaciones.',
      );
    }
  };

  const handleIgnoreRuta = (ruta: Ruta) => {
    if (userId === null) return;
    setIgnoredRouteIds(ignoreRoute(userId, ruta.id));
  };

  const handleRestoreIgnoredRoutes = () => {
    if (userId === null) return;
    clearIgnoredRouteIds(userId);
    setIgnoredRouteIds(new Set());
  };

  const handleDismissRejection = (ruta: Ruta) => {
    if (userId === null) return;
    setDismissedRejectionIds(
      dismissRejection(userId, ruta.id, ruta.validada?.fecha),
    );
  };

  const handleUpdateRuta = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingRuta) return;

    const proporcion = Number(editProporcion);
    const cantidad = Number(editCantidad);
    if (
      !Number.isFinite(proporcion) ||
      proporcion < 1 ||
      proporcion > 100 ||
      !Number.isFinite(cantidad) ||
      cantidad < 1
    ) {
      setActionError(
        'La proporción debe estar entre 1 y 100 y la cantidad de pedidos debe ser mayor que cero.',
      );
      return;
    }

    setIsSaving(true);
    setActionError(null);
    try {
      await rutasService.update(editingRuta.id, {
        fechaRealizacion: new Date(editFecha).toISOString(),
        estado: editEstado,
        proporcionPedidosTipoEntrega: proporcion,
        cantidadTotalPedidos: cantidad,
        zonasIds: editZonas,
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
      const message = `No se puede eliminar la ruta porque su estado es "${ruta.estado}".`;
      setActionError(message);
      window.alert(message);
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
      setPedidosReloadKey((key) => key + 1);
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

  const rutasSinIgnoradas = canValidateRuta
    ? rutas.filter((ruta) => !ignoredRouteIds.has(ruta.id))
    : rutas;

  const rutasPorEstado =
    canValidateRuta && showPendingOnly
      ? rutasSinIgnoradas.filter(
          (ruta) => ruta.estado === 'Pendiente' && !ruta.validada,
        )
      : rutasSinIgnoradas;

  const rutasVisibles =
    centroFiltro === undefined
      ? rutasPorEstado
      : rutasPorEstado.filter((ruta) =>
          rutaPerteneceAlCentro(ruta, centroFiltro),
        );

  const notificacionesRechazo =
    role === 'logistico' && userId !== null
      ? rutas.filter(
          (ruta) =>
            ruta.idLogistico === userId &&
            ruta.validada !== null &&
            !ruta.validada.aprobadoRechazado &&
            !dismissedRejectionIds.has(
              rejectionNotificationKey(ruta.id, ruta.validada.fecha),
            ),
        )
      : [];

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

      {notificacionesRechazo.length > 0 && (
        <section className="ruta-notificaciones">
          <header className="rutas-section-header">
            <h2 className="rutas-section-title">
              Rechazos y ajustes solicitados por supervisión
            </h2>
            <span className="rutas-count">
              {notificacionesRechazo.length}
            </span>
          </header>
          <div className="ruta-notificaciones-list">
            {notificacionesRechazo.map((ruta) => (
              <NotificacionRutaRechazada
                key={ruta.id}
                ruta={ruta}
                zonas={zonas}
                onEdit={() => openEditRutaConSolicitud(ruta)}
                onDelete={() => handleDeleteRuta(ruta)}
                onDismiss={() => handleDismissRejection(ruta)}
              />
            ))}
          </div>
        </section>
      )}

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
                flexWrap: 'wrap',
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
              <select
                className="ruta-pedidos-select"
                value={centroPedidosFiltro ?? ''}
                onChange={(event) =>
                  handleCentroPedidosChange(event.target.value)
                }
                aria-label="Filtrar pedidos por centro"
              >
                <option value="">Todos los centros</option>
                {centros.map((centro) => (
                  <option key={centro.id} value={centro.id}>
                    {centro.nombre}
                  </option>
                ))}
              </select>
              <select
                className="ruta-pedidos-select"
                value={filtroDisponibilidadPedido}
                onChange={(event) =>
                  handleFiltroDisponibilidadChange(event.target.value)
                }
                aria-label="Filtrar pedidos por disponibilidad"
              >
                <option value="todos">Cualquier estado</option>
                <option value="disponible">Disponibles</option>
                <option value="en_otra_ruta">En otra ruta</option>
                <option value="en_camino">En camino</option>
                <option value="entregado">Entregados</option>
                <option value="fallido">Fallidos</option>
              </select>
              <span
                style={{
                  marginLeft: 'auto',
                  fontSize: '12px',
                  color: 'var(--color-text-muted)',
                }}
              >
                Mostrando <strong>{pedidosFiltrados.length}</strong> de{' '}
                <strong>{pedidos.length}</strong> pedidos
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
              ) : pedidosFiltrados.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center' }}>
                  No hay pedidos que coincidan con los filtros.
                </div>
              ) : (
                <table className="pedidos-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}></th>
                      <th>ID / Zona</th>
                      <th>Centro</th>
                      <th>Tipo</th>
                      <th>Prioridad</th>
                      <th>Disponibilidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosFiltrados.map((pedido) => {
                      const disponible = pedidoDisponibleParaRuta(pedido);
                      const disponibilidad =
                        obtenerDisponibilidadPedido(pedido);
                      return (
                        <tr
                          key={pedido.id}
                          style={{
                            backgroundColor: selectedIds.includes(pedido.id)
                              ? 'var(--color-surface-low)'
                              : 'transparent',
                            opacity: disponible ? 1 : 0.6,
                          }}
                        >
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(pedido.id)}
                              disabled={!disponible}
                              title={
                                disponible
                                  ? 'Añadir a la ruta'
                                  : 'Este pedido ya no está disponible'
                              }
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
                              Zona {pedido.zonaId}
                            </span>
                          </td>
                          <td>{pedido.centroNombre}</td>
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
                          <td>
                            <span
                              className={`badge badge--pedido-${disponibilidad
                                .toLowerCase()
                                .replace(/\s+/g, '_')}`}
                            >
                              {disponibilidad}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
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
          <span className="rutas-count">{rutasVisibles.length}</span>
          <select
            className="ruta-centro-filter"
            value={centroFiltro ?? ''}
            onChange={(event) =>
              setCentroFiltro(
                event.target.value
                  ? Number(event.target.value)
                  : undefined,
              )
            }
          >
            <option value="">Todos los centros</option>
            {centros.map((centro) => (
              <option key={centro.id} value={centro.id}>
                {centro.nombre}
              </option>
            ))}
          </select>
          {canValidateRuta && (
            <button
              type="button"
              className={`btn-secondary ruta-filter-button${
                showPendingOnly ? ' ruta-filter-button--active' : ''
              }`}
              onClick={() => setShowPendingOnly((value) => !value)}
            >
              {showPendingOnly
                ? 'Ver todas las rutas'
                : 'Solo pendientes de validación'}
            </button>
          )}
          {canValidateRuta && ignoredRouteIds.size > 0 && (
            <button
              type="button"
              className="btn-secondary ruta-restore-button"
              onClick={handleRestoreIgnoredRoutes}
            >
              Restaurar ignoradas ({ignoredRouteIds.size})
            </button>
          )}
        </header>

        {isLoadingRutas ? (
          <div className="page-loading">Cargando rutas...</div>
        ) : routesError ? (
          <div className="alert-error">{routesError}</div>
        ) : rutasVisibles.length === 0 ? (
          <div className="table-empty">
            {showPendingOnly
              ? 'No hay rutas pendientes de validación.'
              : 'No hay rutas disponibles para tu usuario.'}
          </div>
        ) : (
          <div className="rutas-cards">
            {rutasVisibles.map((ruta) => {
              const estadoVisual = obtenerEstadoVisualRuta(ruta);
              const centrosRuta = obtenerCentrosRuta(ruta);
              const nombresCentros =
                centrosRuta
                  .map(
                    (centro) =>
                      centro.nombre ??
                      centros.find((item) => item.id === centro.id)
                        ?.nombre ??
                      `Centro #${centro.id}`,
                  )
                  .join(', ') || 'Sin centro';
              return (
              <article className="ruta-item" key={ruta.id}>
                <div className="ruta-item-head">
                  <div className="ruta-item-title">
                    <strong>Ruta #{ruta.id}</strong>
                  </div>
                  <span
                    className={`badge badge--ruta-${estadoVisual
                      .toLowerCase()
                      .replace(' ', '_')}`}
                  >
                    {estadoVisual}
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
                    <dt>Centro</dt>
                    <dd className="ruta-item-centro">{nombresCentros}</dd>
                  </div>
                  <div>
                    <dt>Pedidos</dt>
                    <dd>{ruta.cantidadTotalPedidos}</dd>
                  </div>
                  <div>
                    <dt>Vehículo</dt>
                    <dd>
                      {ruta.vehiculo
                        ? `#${ruta.vehiculo.id} · capacidad ${ruta.vehiculo.capacidad}`
                        : 'Sin vehículo'}
                    </dd>
                  </div>
                  <div>
                    <dt>Clasificados</dt>
                    <dd>{ruta.proporcionPedidosTipoEntrega}%</dd>
                  </div>
                  <div>
                    <dt>Zonas</dt>
                    <dd>{ruta.zonasCubiertas.length}</dd>
                  </div>
                </dl>

                {ruta.validada?.observaciones && (
                  <p className="ruta-item-observaciones">
                    {(() => {
                      const solicitud = parsearSolicitudCambio(
                        ruta.validada?.observaciones,
                      );
                      if (!solicitud) return ruta.validada?.observaciones;
                      return `Ajuste solicitado: ${describirCriteriosSolicitados(
                        solicitud,
                        zonas,
                      ).join(' · ')}`;
                    })()}
                  </p>
                )}

                <button
                  type="button"
                  className="btn-secondary ruta-mapa-button"
                  onClick={() => void openMapaRuta(ruta)}
                >
                  <MapaIcon size={15} />
                  Ver recorrido en el mapa
                </button>

                {(canAssignRuta ||
                  canModifyRuta(ruta) ||
                  canValidateRuta ||
                  esRepartidorAsignado(ruta)) && (
                  <div className="ruta-item-actions">
                    {puedeIniciarRuta(ruta) && (
                      <button
                        type="button"
                        className="btn-icon"
                        title="Iniciar ruta"
                        aria-label={`Iniciar ruta ${ruta.id}`}
                        onClick={() => setStartingRuta(ruta)}
                      >
                        <Play size={15} />
                      </button>
                    )}
                    {puedeEjecutarRuta(ruta) && (
                      <button
                        type="button"
                        className="btn-icon"
                        title={
                          ruta.estado === 'Terminada'
                            ? 'Ver entregas'
                            : 'Ejecutar ruta'
                        }
                        aria-label={`Ejecutar ruta ${ruta.id}`}
                        onClick={() => setExecutingRuta(ruta)}
                      >
                        <ClipboardCheck size={15} />
                      </button>
                    )}
                    {canValidateRuta &&
                      ruta.estado === 'Pendiente' &&
                      !ruta.validada && (
                        <button
                          type="button"
                          className="btn-icon"
                          title="Validar ruta"
                          aria-label={`Validar ruta ${ruta.id}`}
                          onClick={() => openValidarRuta(ruta)}
                        >
                          <CheckCircle2 size={15} />
                        </button>
                      )}
                    {puedeSolicitarAjuste(ruta) && (
                      <button
                        type="button"
                        className="btn-icon"
                        title="Solicitar ajuste de equilibrio"
                        aria-label={`Solicitar ajuste de equilibrio para la ruta ${ruta.id}`}
                        onClick={() => openRequestCambio(ruta)}
                      >
                        <SlidersHorizontal size={15} />
                      </button>
                    )}
                    {canValidateRuta && !ignoredRouteIds.has(ruta.id) && (
                      <button
                        type="button"
                        className="btn-icon"
                        title="Ocultar ruta de mi lista"
                        aria-label={`Ocultar ruta ${ruta.id} de mi lista`}
                        onClick={() => handleIgnoreRuta(ruta)}
                      >
                        <EyeOff size={15} />
                      </button>
                    )}
                    {puedeAsignarRuta(ruta) && (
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
                    {canDeleteRuta(ruta) && (
                      <button
                        type="button"
                        className="btn-icon btn-icon--danger"
                        title="Eliminar ruta"
                        aria-label={`Eliminar ruta ${ruta.id}`}
                        onClick={() => handleDeleteRuta(ruta)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                )}
              </article>
              );
            })}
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
        isOpen={startingRuta !== null}
        title={`Iniciar ruta #${startingRuta?.id ?? ''}`}
        onClose={() => setStartingRuta(null)}
      >
        {startingRuta && (
          <IniciarRutaForm
            ruta={startingRuta}
            onStarted={handleStartedRuta}
            onCancel={() => setStartingRuta(null)}
          />
        )}
      </Modal>

      <Modal
        isOpen={executingRuta !== null}
        title={`Ruta #${executingRuta?.id ?? ''}`}
        onClose={() => setExecutingRuta(null)}
      >
        {executingRuta && (
          <EjecutarRutaModal
            key={executingRuta.id}
            ruta={executingRuta}
            onUpdated={handleRouteUpdated}
            onClose={() => setExecutingRuta(null)}
          />
        )}
      </Modal>

      <Modal
        isOpen={validatingRuta !== null}
        title={`Validar ruta #${validatingRuta?.id ?? ''}`}
        onClose={closeValidarRuta}
      >
        <ValidarRutaModal
          key={validatingRuta?.id ?? 'closed'}
          ruta={validatingRuta}
          onValidated={handleValidatedRuta}
          onCancel={closeValidarRuta}
        />
      </Modal>

      <Modal
        isOpen={requestingRuta !== null}
        title={`Solicitar ajuste de equilibrio · Ruta #${requestingRuta?.id ?? ''}`}
        onClose={closeRequestCambio}
      >
        {requestingRuta && (
          <SolicitarCambioRutaModal
            key={requestingRuta.id}
            ruta={requestingRuta}
            onRequested={handleRequestedCambio}
            onCancel={closeRequestCambio}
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

          <div className="form-group">
            <label htmlFor="ruta-proporcion">
              Proporción de pedidos clasificados (%)
            </label>
            <input
              id="ruta-proporcion"
              type="number"
              min={1}
              max={100}
              value={editProporcion}
              onChange={(event) => setEditProporcion(event.target.value)}
              disabled={isSaving}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="ruta-cantidad">Cantidad total de pedidos</label>
            <input
              id="ruta-cantidad"
              type="number"
              min={1}
              value={editCantidad}
              onChange={(event) => setEditCantidad(event.target.value)}
              disabled={isSaving}
              required
            />
          </div>

          <div className="form-group">
            <span>Zonas cubiertas</span>
            {isLoadingZonas ? (
              <p className="ruta-edit-zonas-status">Cargando zonas...</p>
            ) : zonasError ? (
              <p className="alert-error">{zonasError}</p>
            ) : zonas.length === 0 ? (
              <p className="ruta-edit-zonas-status">
                No hay zonas registradas.
              </p>
            ) : (
              <div className="ruta-edit-zonas">
                {zonas.map((zona) => (
                  <label key={zona.id} htmlFor={`ruta-zona-${zona.id}`}>
                    <input
                      id={`ruta-zona-${zona.id}`}
                      type="checkbox"
                      checked={editZonas.includes(zona.id)}
                      onChange={() => toggleEditZona(zona.id)}
                      disabled={isSaving}
                    />
                    {zona.nombre}
                  </label>
                ))}
              </div>
            )}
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
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setRutaAEliminar(null)}
          >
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

      <Modal
        className="modal--wide"
        isOpen={mapaAbierto !== null}
        title={`Mapa de la ruta #${mapaAbierto?.id ?? ''}`}
        onClose={closeMapaRuta}
      >
        {isLoadingMapa ? (
          <div className="page-loading">Cargando recorrido...</div>
        ) : mapaError ? (
          <div className="alert-error">{mapaError}</div>
        ) : mapaDetalle ? (
          <div className="mapa-ruta-container">
            <MapaRuta
              key={mapaDetalle.id}
              paradas={mapaDetalle.paradas ?? []}
              centro={obtenerCentroRuta(mapaDetalle)}
              geometria={mapaGeometria}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
