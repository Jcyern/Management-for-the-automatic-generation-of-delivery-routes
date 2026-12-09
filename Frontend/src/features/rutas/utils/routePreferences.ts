const IGNORED_ROUTES_KEY = 'rutas:supervisor:ignoradas';
const DISMISSED_REJECTIONS_KEY = 'rutas:coordinador:rechazos-descartados';

function readValues(key: string, userId: number | null): string[] {
  if (userId === null) return [];

  try {
    const raw = window.localStorage.getItem(`${key}:${userId}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === 'string');
  } catch {
    return [];
  }
}

function writeValues(key: string, userId: number, values: string[]): void {
  try {
    window.localStorage.setItem(`${key}:${userId}`, JSON.stringify(values));
  } catch {
    return;
  }
}

/**
 * Loads the routes a supervisor chose to remove from the validation feed.
 *
 * @param userId Supervisor identifier.
 * @returns Ignored route identifiers.
 */
export function getIgnoredRouteIds(userId: number | null): Set<number> {
  return new Set(
    readValues(IGNORED_ROUTES_KEY, userId).map((value) => Number(value)),
  );
}

/**
 * Persists a route as ignored for the supervisor validation feed.
 *
 * @param userId Supervisor identifier.
 * @param routeId Route identifier.
 * @returns Updated ignored route identifiers.
 */
export function ignoreRoute(userId: number, routeId: number): Set<number> {
  const ids = getIgnoredRouteIds(userId);
  ids.add(routeId);
  writeValues(
    IGNORED_ROUTES_KEY,
    userId,
    [...ids].map((id) => String(id)),
  );
  return ids;
}

/**
 * Removes every ignored route for a supervisor.
 *
 * @param userId Supervisor identifier.
 */
export function clearIgnoredRouteIds(userId: number): void {
  try {
    window.localStorage.removeItem(`${IGNORED_ROUTES_KEY}:${userId}`);
  } catch {
    return;
  }
}

/**
 * Builds the key that identifies one rejection notification.
 *
 * @param routeId Route identifier.
 * @param rejectionDate ISO date of the supervisor decision.
 * @returns Stable notification key.
 */
export function rejectionNotificationKey(
  routeId: number,
  rejectionDate?: string | null,
): string {
  return `${routeId}:${rejectionDate ?? 'sin-fecha'}`;
}

/**
 * Loads the rejected-route notifications dismissed by a coordinator.
 *
 * @param userId Coordinator identifier.
 * @returns Dismissed notification keys.
 */
export function getDismissedRejectionIds(
  userId: number | null,
): Set<string> {
  return new Set(readValues(DISMISSED_REJECTIONS_KEY, userId));
}

/**
 * Persists a rejected-route notification as dismissed.
 *
 * @param userId Coordinator identifier.
 * @param routeId Route identifier.
 * @param rejectionDate ISO date of the supervisor decision.
 * @returns Updated dismissed notification keys.
 */
export function dismissRejection(
  userId: number,
  routeId: number,
  rejectionDate?: string | null,
): Set<string> {
  const keys = getDismissedRejectionIds(userId);
  keys.add(rejectionNotificationKey(routeId, rejectionDate));
  writeValues(DISMISSED_REJECTIONS_KEY, userId, [...keys]);
  return keys;
}
