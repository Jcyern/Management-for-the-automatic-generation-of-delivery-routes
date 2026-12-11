/**
 * Compact login form shown inside the public landing page.
 *
 * It shares the authentication context with the full-screen login page, so
 * both entry points produce the same session. Validation runs locally and
 * the backend error is announced in the status line.
 */

import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../../auth/context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Returns the first validation problem of the form, or an empty string.
 *
 * @param email - Email typed by the user.
 * @param password - Password typed by the user.
 * @returns A human readable hint for the first invalid field.
 */
function getValidationHint(email: string, password: string): string {
  if (!email.trim()) return 'Introduce tu correo electrónico.';
  if (!EMAIL_PATTERN.test(email)) return 'El correo no tiene un formato válido.';
  if (!password) return 'Introduce tu contraseña.';
  return '';
}

export function LoginPanel() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const emailInvalid =
    hint.startsWith('Introduce tu correo') || hint.startsWith('El correo');
  const passwordInvalid = hint === 'Introduce tu contraseña.';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Read the submitted values from the form itself, so autofill or a
    // password manager that skips `onChange` still logs in.
    const data = new FormData(event.currentTarget);
    const submittedEmail = String(data.get('email') ?? '').trim();
    const submittedPassword = String(data.get('password') ?? '');

    setError('');
    const problem = getValidationHint(submittedEmail, submittedPassword);
    setHint(problem);

    if (problem) return;

    setIsSubmitting(true);
    try {
      await login(submittedEmail, submittedPassword);
      navigate('/dashboard');
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : 'Error al iniciar sesión',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="access-form" onSubmit={handleSubmit} noValidate>
      <div className="access-field">
        <label htmlFor="landing-email">Correo electrónico</label>
        <div className="access-input">
          <Mail size={17} aria-hidden="true" />
          <input
            id="landing-email"
            name="email"
            type="email"
            inputMode="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setHint('');
            }}
            placeholder="usuario@ejemplo.com"
            autoComplete="email"
            spellCheck={false}
            disabled={isSubmitting}
            aria-invalid={emailInvalid}
            aria-describedby="landing-login-status"
          />
        </div>
      </div>

      <div className="access-field">
        <label htmlFor="landing-password">Contraseña</label>
        <div className="access-input">
          <Lock size={17} aria-hidden="true" />
          <input
            id="landing-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setHint('');
            }}
            placeholder="Tu contraseña"
            autoComplete="current-password"
            disabled={isSubmitting}
            aria-invalid={passwordInvalid}
            aria-describedby="landing-login-status"
          />
          <button
            type="button"
            className="access-reveal"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <EyeOff size={17} aria-hidden="true" />
            ) : (
              <Eye size={17} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div
        className="access-status"
        id="landing-login-status"
        role="status"
        aria-live="polite"
      >
        {hint && <p className="access-hint">{hint}</p>}
        {error && <p className="access-error">{error}</p>}
      </div>

      <button type="submit" className="btn access-submit" disabled={isSubmitting}>
        {isSubmitting ? 'Entrando…' : 'Iniciar sesión'}
        {!isSubmitting && <ArrowRight size={18} aria-hidden="true" />}
      </button>
    </form>
  );
}
