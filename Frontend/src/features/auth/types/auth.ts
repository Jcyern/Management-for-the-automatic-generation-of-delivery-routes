/**
 * Roles available in the delivery route management system.
 */
export type UserRole = 'logistico' | 'repartidor' | 'supervisor' | 'admin';

/**
 * Represents an authenticated user in the system.
 */
export interface User {
  /** Unique identifier of the user. */
  id: string;

  /** Full name of the user. */
  name: string;

  /** Email address, used as the login credential. */
  email: string;

  /** Role that determines the user's permissions in the system. */
  role: UserRole;

  /** Distribution centers where the user can create orders and routes. */
  centrosCrearIds?: number[];

  /** Distribution centers where the user can validate routes. */
  centrosValidarIds?: number[];

  /** Every distribution center associated with the user. */
  centroIds?: number[];

  /** Fleet assigned to a delivery driver. */
  flotaId?: number;

  /** Name of the fleet assigned to a delivery driver. */
  flotaNombre?: string;
}

/**
 * Result of a successful authentication against the backend.
 */
export interface LoginResult {
  /** Authenticated user mapped to the frontend shape. */
  user: User;

  /** JWT access token used to authorize subsequent API requests. */
  token: string;
}

/**
 * Contract of the authentication context exposed to the entire application.
 */
export interface AuthContextType {
  /** Currently authenticated user, or `null` if there is no active session. */
  user: User | null;

  /** JWT access token of the active session, or `null` without a session. */
  token: string | null;

  /** Whether there is an authenticated user right now. */
  isAuthenticated: boolean;

  /** Whether the session is still initializing; restoration is synchronous. */
  isLoading: boolean;

  /**
   * Authenticates a user with email and password.
   *
   * @param email - User's email address.
   * @param password - User's plain-text password.
   * @returns A promise that resolves when the login completes.
   * @throws Error if the credentials are invalid.
   */
  login: (email: string, password: string) => Promise<void>;

  /** Logs out the current user and clears the local storage. */
  logout: () => void;
}