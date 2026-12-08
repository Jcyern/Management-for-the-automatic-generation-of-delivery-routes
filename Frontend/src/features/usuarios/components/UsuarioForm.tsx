import { useState, type FormEvent } from 'react';
import { useCentros } from '../../centros/hooks/useCentros';
import { useFlotas } from '../../flotas/hooks/useFlotas';
import type { CrearUsuarioInput, UsuarioRol } from '../types/usuario';
import './UsuarioForm.css';

interface UsuarioFormProps {
  /** Callback fired with the validated user creation payload. */
  onSubmit: (data: CrearUsuarioInput) => void;

  /** Callback fired when the user cancels. */
  onCancel: () => void;

  /** Whether the submit is currently in progress. */
  isSubmitting?: boolean;
}

interface FormErrors {
  nombre?: string;
  email?: string;
  password?: string;
  edad?: string;
  idFlota?: string;
}

const ROLES: Array<{ value: UsuarioRol; label: string }> = [
  { value: 'logistico', label: 'Logístico' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'administrador', label: 'Administrador' },
  { value: 'repartidor', label: 'Repartidor' },
];

function toggleId(ids: number[], id: number): number[] {
  return ids.includes(id)
    ? ids.filter((current) => current !== id)
    : [...ids, id];
}

/**
 * Form for creating users with their role-specific profile data.
 *
 * Light client-side validation covers required fields, email format,
 * password length, driver age and fleet selection. Duplicate emails and
 * profile consistency are enforced by the backend.
 */
export function UsuarioForm({
  onSubmit,
  onCancel,
  isSubmitting = false,
}: UsuarioFormProps) {
  const { flotas, isLoading: flotasLoading, error: flotasError } = useFlotas();
  const {
    centros,
    isLoading: centrosLoading,
    error: centrosError,
  } = useCentros();

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<UsuarioRol>('logistico');
  const [edad, setEdad] = useState('');
  const [idFlota, setIdFlota] = useState('');
  const [centrosIds, setCentrosIds] = useState<number[]>([]);
  const [centrosCrearIds, setCentrosCrearIds] = useState<number[]>([]);
  const [centrosValidarIds, setCentrosValidarIds] = useState<number[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});

  const clearError = (field: keyof FormErrors) => {
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const handleRoleChange = (value: UsuarioRol) => {
    setRol(value);
    setErrors({});
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    const nombreLimpio = nombre.trim();
    const emailLimpio = email.trim();
    const nextErrors: FormErrors = {};

    if (!nombreLimpio) {
      nextErrors.nombre = 'El nombre es obligatorio.';
    }
    if (!emailLimpio) {
      nextErrors.email = 'El correo es obligatorio.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpio)) {
      nextErrors.email = 'Introduce un correo válido.';
    }
    if (!password) {
      nextErrors.password = 'La contraseña es obligatoria.';
    } else if (password.length < 8) {
      nextErrors.password =
        'La contraseña debe tener al menos 8 caracteres.';
    }

    if (rol === 'repartidor') {
      const edadNum = Number(edad.trim());
      if (
        !edad.trim() ||
        !Number.isInteger(edadNum) ||
        edadNum < 18
      ) {
        nextErrors.edad = 'La edad debe ser un número entero mayor o igual a 18.';
      }

      const flotaId = Number(idFlota);
      if (!idFlota || !Number.isInteger(flotaId) || flotaId <= 0) {
        nextErrors.idFlota = 'Selecciona una flota.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (rol === 'repartidor') {
      onSubmit({
        nombre: nombreLimpio,
        email: emailLimpio,
        password,
        rol,
        edad: Number(edad.trim()),
        idFlota: Number(idFlota),
        centrosIds,
      });
      return;
    }

    onSubmit({
      nombre: nombreLimpio,
      email: emailLimpio,
      password,
      rol,
      centrosCrearIds,
      centrosValidarIds,
    });
  };

  const renderCentroChecklist = (
    ids: number[],
    onChange: (id: number) => void,
    label: string,
  ) => (
    <fieldset className="usuario-form-centros">
      <legend>{label}</legend>
      {centrosLoading ? (
        <span className="usuario-form-hint">Cargando centros...</span>
      ) : centrosError ? (
        <span className="usuario-form-hint">{centrosError}</span>
      ) : centros.length === 0 ? (
        <span className="usuario-form-hint">
          No hay centros registrados.
        </span>
      ) : (
        <div className="usuario-form-checklist">
          {centros.map((centro) => (
            <label key={centro.id} className="usuario-form-check">
              <input
                type="checkbox"
                checked={ids.includes(centro.id)}
                onChange={() => onChange(centro.id)}
                disabled={isSubmitting}
              />
              <span>{centro.nombre}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );

  return (
    <form className="usuario-form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="usuario-nombre">Nombre</label>
        <input
          id="usuario-nombre"
          type="text"
          value={nombre}
          onChange={(event) => {
            setNombre(event.target.value);
            clearError('nombre');
          }}
          placeholder="Ej. Ana Pérez"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.nombre)}
        />
        {errors.nombre && <span className="form-error">{errors.nombre}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="usuario-email">Correo</label>
        <input
          id="usuario-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearError('email');
          }}
          placeholder="usuario@rutas.local"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.email)}
        />
        {errors.email && <span className="form-error">{errors.email}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="usuario-password">Contraseña</label>
        <input
          id="usuario-password"
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearError('password');
          }}
          placeholder="Mínimo 8 caracteres"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.password)}
        />
        {errors.password && (
          <span className="form-error">{errors.password}</span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="usuario-rol">Rol</label>
        <select
          id="usuario-rol"
          value={rol}
          onChange={(event) =>
            handleRoleChange(event.target.value as UsuarioRol)
          }
          disabled={isSubmitting}
        >
          {ROLES.map((role) => (
            <option key={role.value} value={role.value}>
              {role.label}
            </option>
          ))}
        </select>
      </div>

      {rol === 'repartidor' ? (
        <>
          <div className="usuario-form-row">
            <div className="form-group">
              <label htmlFor="usuario-edad">Edad</label>
              <input
                id="usuario-edad"
                type="number"
                min="18"
                step="1"
                value={edad}
                onChange={(event) => {
                  setEdad(event.target.value);
                  clearError('edad');
                }}
                placeholder="Ej. 30"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.edad)}
              />
              {errors.edad && (
                <span className="form-error">{errors.edad}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="usuario-flota">Flota</label>
              <select
                id="usuario-flota"
                value={idFlota}
                onChange={(event) => {
                  setIdFlota(event.target.value);
                  clearError('idFlota');
                }}
                disabled={isSubmitting || flotasLoading}
                aria-invalid={Boolean(errors.idFlota)}
              >
                <option value="" disabled>
                  Selecciona una flota
                </option>
                {flotas.map((flota) => (
                  <option key={flota.id} value={String(flota.id)}>
                    {flota.nombre}
                  </option>
                ))}
              </select>
              {flotasLoading && (
                <span className="usuario-form-hint">Cargando flotas...</span>
              )}
              {flotasError && (
                <span className="usuario-form-hint">{flotasError}</span>
              )}
              {errors.idFlota && (
                <span className="form-error">{errors.idFlota}</span>
              )}
            </div>
          </div>

          {renderCentroChecklist(
            centrosIds,
            (id) => setCentrosIds((current) => toggleId(current, id)),
            'Centros asignados',
          )}
        </>
      ) : (
        <>
          {renderCentroChecklist(
            centrosCrearIds,
            (id) =>
              setCentrosCrearIds((current) => toggleId(current, id)),
            'Centros para crear rutas',
          )}
          {renderCentroChecklist(
            centrosValidarIds,
            (id) =>
              setCentrosValidarIds((current) => toggleId(current, id)),
            'Centros para validar rutas',
          )}
        </>
      )}

      <div className="usuario-form-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </button>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Creando...' : 'Crear usuario'}
        </button>
      </div>
    </form>
  );
}
