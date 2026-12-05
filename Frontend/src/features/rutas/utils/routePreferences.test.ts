import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearIgnoredRouteIds,
  dismissRejection,
  getDismissedRejectionIds,
  getIgnoredRouteIds,
  ignoreRoute,
  rejectionNotificationKey,
} from './routePreferences';

describe('routePreferences', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('stores ignored routes per supervisor', () => {
    ignoreRoute(3, 7);
    ignoreRoute(3, 9);
    ignoreRoute(4, 11);

    expect(getIgnoredRouteIds(3)).toEqual(new Set([7, 9]));
    expect(getIgnoredRouteIds(4)).toEqual(new Set([11]));
  });

  it('clears every ignored route for one supervisor', () => {
    ignoreRoute(3, 7);
    clearIgnoredRouteIds(3);

    expect(getIgnoredRouteIds(3)).toEqual(new Set());
  });

  it('does not share dismissed rejections between coordinators', () => {
    dismissRejection(5, 7, '2026-12-02T10:00:00.000Z');

    expect(
      getDismissedRejectionIds(5).has(
        rejectionNotificationKey(7, '2026-12-02T10:00:00.000Z'),
      ),
    ).toBe(true);
    expect(getDismissedRejectionIds(6)).toEqual(new Set());
  });

  it('keeps a new rejection visible after the coordinator edits the route', () => {
    dismissRejection(5, 7, '2026-12-02T10:00:00.000Z');

    expect(
      getDismissedRejectionIds(5).has(
        rejectionNotificationKey(7, '2026-12-04T08:00:00.000Z'),
      ),
    ).toBe(false);
  });
});
