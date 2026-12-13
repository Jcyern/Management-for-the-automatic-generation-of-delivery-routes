/** Event dispatched when the API rejects the session with a 401. */
export const AUTH_EXPIRED_EVENT = 'auth:expired';

/**
 * Notifies the authentication provider that the current session is no longer
 * valid, so it can clear the stored session and send the user to the login
 * page.
 */
export function notifyAuthExpired(): void {
  window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
}
