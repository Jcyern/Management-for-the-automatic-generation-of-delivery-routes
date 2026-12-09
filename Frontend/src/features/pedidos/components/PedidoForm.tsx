import { useMemo, useState, type FormEvent, type ChangeEvent } from 'react';
import { useCentrosPedido } from '../hooks/useCentrosPedido';
import type {
  PedidoCreateInput,
  TipoEntrega,
  Prioridad,
} from '../types/pedido';
import {
  TIPO_ENTREGA_LABELS,
  PRIORIDAD_LABELS,
} from '../constants/pedidoLabels';
import './PedidoForm.css';

/**
 * Form data shape used internally by the form.
 * Numeric ids and dates stay as strings while the user edits.
 */
interface PedidoFormData {
  destinatario: string;
  direccion: string;
  centroId: string;
  zonaId: string;
  tipoEntrega: TipoEntrega;
  prioridad: Prioridad;
  fechaPrevista: string;
}

interface PedidoFormProps {
  /** Callback fired with the order payload when the user submits. */
  onSubmit: (data: PedidoCreateInput) => void | Promise<void>;

  /** Callback fired when the user cancels. */
  onCancel: () => void;

  /** Whether the submit is currently in progress. */
  isSubmitting?: boolean;

  /** Existing values used when editing an order. */
  initialData?: Partial<PedidoFormData>;

  /** Label shown on the submit button. */
  submitLabel?: string;
}

const EMPTY_FORM: PedidoFormData = {
  destinatario: '',
  direccion: '',
  centroId: '',
  zonaId: '',
  tipoEntrega: 'paqueteria',
  prioridad: 'media',
  fechaPrevista: '',
};

/**
 * Form for creating or editing delivery orders.
 *
 * Centers and their zones come from the backend, so a coordinator can only
 * choose from the centers they are authorized to use. The expected delivery
 * date is optional: when omitted, the backend derives it from the priority.
 */
export function PedidoForm({
  onSubmit,
  onCancel,
  isSubmitting = false,
  initialData,
  submitLabel = 'Crear pedido',
}: PedidoFormProps) {
  const { centros, isLoading: isLoadingCentros, error: centrosError } =
    useCentrosPedido();
  const [data, setData] = useState<PedidoFormData>({
    ...EMPTY_FORM,
    ...initialData,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof PedidoFormData, string>>
  >({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const zonasDisponibles = useMemo(() => {
    const centro = centros.find((item) => item.id === Number(data.centroId));
    return centro?.zonas ?? [];
  }, [centros, data.centroId]);

  const update = <K extends keyof PedidoFormData>(
    key: K,
    value: PedidoFormData[K],
  ) => {
    setData((prev) => ({ ...prev, [key]: value }));
    setSubmitError(null);
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleText =
    (key: 'destinatario' | 'direccion') =>
    (e: ChangeEvent<HTMLInputElement>) =>
      update(key, e.target.value);

  const handleCentro = (e: ChangeEvent<HTMLSelectElement>) => {
    setData((prev) => ({
      ...prev,
      centroId: e.target.value,
      zonaId: '',
    }));
    setSubmitError(null);
    setErrors((prev) => ({ ...prev, centroId: undefined, zonaId: undefined }));
  };

  const handleZona = (e: ChangeEvent<HTMLSelectElement>) =>
    update('zonaId', e.target.value);

  const handleTipoEntrega = (e: ChangeEvent<HTMLSelectElement>) =>
    update('tipoEntrega', e.target.value as TipoEntrega);

  const handlePrioridad = (e: ChangeEvent<HTMLSelectElement>) =>
    update('prioridad', e.target.value as Prioridad);

  const handleFechaPrevista = (e: ChangeEvent<HTMLInputElement>) =>
    update('fechaPrevista', e.target.value);

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!data.destinatario.trim()) {
      next.destinatario = 'El destinatario es obligatorio.';
    }
    if (!data.direccion.trim()) {
      next.direccion = 'La dirección es obligatoria.';
    }
    if (!data.centroId) {
      next.centroId = 'Seleccione un centro.';
    }
    if (!data.zonaId) {
      next.zonaId = 'Seleccione una zona.';
    }
    if (
      data.fechaPrevista &&
      Number.isNaN(new Date(data.fechaPrevista).getTime())
    ) {
      next.fechaPrevista = 'La fecha prevista no es válida.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;

    setSubmitError(null);

    try {
      await onSubmit({
        destinatario: data.destinatario.trim(),
        direccion: data.direccion.trim(),
        centroId: Number(data.centroId),
        zonaId: Number(data.zonaId),
        tipoEntrega: data.tipoEntrega,
        prioridad: data.prioridad,
        ...(data.fechaPrevista ? { fechaPrevista: data.fechaPrevista } : {}),
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'No se pudo guardar el pedido.',
      );
    }
  };

  return (
    <form className="pedido-form" onSubmit={handleSubmit} noValidate>
      {centrosError && <div className="alert-error">{centrosError}</div>}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="destinatario">Destinatario</label>
          <input
            id="destinatario"
            type="text"
            value={data.destinatario}
            onChange={handleText('destinatario')}
            placeholder="Nombre de quien recibe"
            disabled={isSubmitting}
          />
          {errors.destinatario && (
            <span className="form-error">{errors.destinatario}</span>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="direccion">Dirección</label>
          <input
            id="direccion"
            type="text"
            value={data.direccion}
            onChange={handleText('direccion')}
            placeholder="Calle, número, reparto"
            disabled={isSubmitting}
          />
          {errors.direccion && (
            <span className="form-error">{errors.direccion}</span>
          )}
        </div>
      </div>

      <div className="form-row form-row--split">
        <div className="form-group">
          <label htmlFor="centro">Centro</label>
          <select
            id="centro"
            value={data.centroId}
            onChange={handleCentro}
            disabled={isSubmitting || isLoadingCentros}
          >
            <option value="">
              {isLoadingCentros ? 'Cargando centros...' : 'Seleccione un centro'}
            </option>
            {centros.map((centro) => (
              <option key={centro.id} value={centro.id}>
                {centro.nombre}
              </option>
            ))}
          </select>
          {errors.centroId && (
            <span className="form-error">{errors.centroId}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="zona">Zona</label>
          <select
            id="zona"
            value={data.zonaId}
            onChange={handleZona}
            disabled={isSubmitting || !data.centroId}
          >
            <option value="">
              {data.centroId
                ? 'Seleccione una zona'
                : 'Seleccione un centro primero'}
            </option>
            {zonasDisponibles.map((zona) => (
              <option key={zona.id} value={zona.id}>
                {zona.nombre}
              </option>
            ))}
          </select>
          {errors.zonaId && (
            <span className="form-error">{errors.zonaId}</span>
          )}
        </div>
      </div>

      <div className="form-row form-row--split">
        <div className="form-group">
          <label htmlFor="tipoEntrega">Tipo de entrega</label>
          <select
            id="tipoEntrega"
            value={data.tipoEntrega}
            onChange={handleTipoEntrega}
            disabled={isSubmitting}
          >
            {(Object.keys(TIPO_ENTREGA_LABELS) as TipoEntrega[]).map((key) => (
              <option key={key} value={key}>
                {TIPO_ENTREGA_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="prioridad">Prioridad</label>
          <select
            id="prioridad"
            value={data.prioridad}
            onChange={handlePrioridad}
            disabled={isSubmitting}
          >
            {(Object.keys(PRIORIDAD_LABELS) as Prioridad[]).map((key) => (
              <option key={key} value={key}>
                {PRIORIDAD_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="fechaPrevista">Fecha prevista</label>
          <input
            id="fechaPrevista"
            type="datetime-local"
            value={data.fechaPrevista}
            onChange={handleFechaPrevista}
            disabled={isSubmitting}
          />
          <span className="form-hint">
            Opcional. Si se deja vacía, se calcula según la prioridad.
          </span>
          {errors.fechaPrevista && (
            <span className="form-error">{errors.fechaPrevista}</span>
          )}
        </div>
      </div>

      {submitError && <div className="alert-error">{submitError}</div>}

      <div className="pedido-form-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="btn-primary"
          disabled={isSubmitting || isLoadingCentros}
        >
          {isSubmitting ? 'Guardando...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
