import type { PersistedState, RouteResult, Stop } from './types';

export const STORAGE_KEY = 'santa-route-pwa-v1';

export function emptyState(): PersistedState {
  return {
    version: 1,
    stops: [],
    activeStopIndex: 0,
    roundTrip: false,
    route: null
  };
}

function isStop(value: unknown): value is Stop {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const stop = value as Record<string, unknown>;
  const kidsCountValid =
    stop.kidsCount === undefined ||
    (typeof stop.kidsCount === 'number' &&
      Number.isInteger(stop.kidsCount) &&
      stop.kidsCount >= 0);
  const kidsDetailsValid =
    stop.kidsDetails === undefined || typeof stop.kidsDetails === 'string';
  const notesValid = stop.notes === undefined || typeof stop.notes === 'string';
  const paymentMethodValid =
    stop.paymentMethod === undefined ||
    stop.paymentMethod === 'cash' ||
    stop.paymentMethod === 'mobilepay' ||
    stop.paymentMethod === 'other';
  const paymentNoteValid =
    stop.paymentNote === undefined || typeof stop.paymentNote === 'string';
  const paymentDoneValid =
    stop.paymentDone === undefined || typeof stop.paymentDone === 'boolean';
  return (
    typeof stop.id === 'string' &&
    typeof stop.address === 'string' &&
    typeof stop.lat === 'number' &&
    Number.isFinite(stop.lat) &&
    typeof stop.lon === 'number' &&
    Number.isFinite(stop.lon) &&
    kidsCountValid &&
    kidsDetailsValid &&
    notesValid &&
    paymentMethodValid &&
    paymentNoteValid &&
    paymentDoneValid
  );
}

function isRoute(value: unknown): value is RouteResult {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const route = value as Record<string, unknown>;
  return (
    Array.isArray(route.stopIds) &&
    route.stopIds.every((id) => typeof id === 'string') &&
    typeof route.roundTrip === 'boolean' &&
    typeof route.distanceMeters === 'number' &&
    Number.isFinite(route.distanceMeters) &&
    typeof route.durationSeconds === 'number' &&
    Number.isFinite(route.durationSeconds) &&
    Array.isArray(route.path) &&
    route.path.every(
      (point) =>
        Array.isArray(point) &&
        point.length === 2 &&
        typeof point[0] === 'number' &&
        Number.isFinite(point[0]) &&
        typeof point[1] === 'number' &&
        Number.isFinite(point[1])
    )
  );
}

export function loadState(storage: Pick<Storage, 'getItem'>): PersistedState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyState();
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.stops) ||
      !parsed.stops.every(isStop)
    ) {
      return emptyState();
    }

    const stops = parsed.stops;
    const roundTrip = typeof parsed.roundTrip === 'boolean' ? parsed.roundTrip : false;
    const storedRoute = isRoute(parsed.route) ? parsed.route : null;
    const route =
      storedRoute &&
      storedRoute.roundTrip === roundTrip &&
      storedRoute.stopIds.length === stops.length &&
      storedRoute.stopIds.every((id, index) => id === stops[index].id)
        ? storedRoute
        : null;
    const activeStopIndex =
      typeof parsed.activeStopIndex === 'number' &&
      Number.isInteger(parsed.activeStopIndex) &&
      parsed.activeStopIndex >= 0
        ? parsed.activeStopIndex
        : 0;

    return { version: 1, stops, activeStopIndex, roundTrip, route };
  } catch {
    return emptyState();
  }
}

export function saveState(
  state: PersistedState,
  storage: Pick<Storage, 'setItem'>
): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}
