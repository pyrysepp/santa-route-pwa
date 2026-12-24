import type { RouteLeg, RouteResult, RouteStep, Stop } from './types';

const OSRM_ENDPOINT = 'https://router.project-osrm.org';
const MAX_COORDINATES_PER_REQUEST = 25;

interface OsrmRoute {
  distance?: number;
  duration?: number;
  geometry?: {
    coordinates?: Array<[number, number]>;
  };
  legs?: OsrmLeg[];
}

interface OsrmLeg {
  distance?: number;
  duration?: number;
  steps?: OsrmStep[];
}

interface OsrmStep {
  distance?: number;
  duration?: number;
  name?: string;
  geometry?: {
    coordinates?: Array<[number, number]>;
  };
  maneuver?: {
    type?: string;
    modifier?: string;
    location?: [number, number];
  };
}

interface OsrmResponse {
  code?: string;
  message?: string;
  routes?: OsrmRoute[];
}

function toLatLon(coordinates: Array<[number, number]>): Array<[number, number]> {
  return coordinates.map(([lon, lat]) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new Error('The routing service returned an invalid route.');
    }
    return [lat, lon];
  });
}

function parseSteps(steps: OsrmStep[] | undefined): RouteStep[] {
  if (!Array.isArray(steps)) {
    return [];
  }
  const parsed: RouteStep[] = [];
  for (const step of steps) {
    const coordinates = step.geometry?.coordinates;
    const location = step.maneuver?.location;
    if (
      !step.maneuver?.type ||
      !Array.isArray(coordinates) ||
      coordinates.length === 0 ||
      !Array.isArray(location) ||
      location.length !== 2 ||
      !Number.isFinite(step.distance) ||
      !Number.isFinite(step.duration)
    ) {
      continue;
    }
    const [lon, lat] = location;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      continue;
    }
    parsed.push({
      maneuverType: step.maneuver.type,
      maneuverModifier: typeof step.maneuver.modifier === 'string' ? step.maneuver.modifier : null,
      name: typeof step.name === 'string' ? step.name : '',
      distanceMeters: step.distance as number,
      durationSeconds: step.duration as number,
      location: [lat, lon],
      path: toLatLon(coordinates)
    });
  }
  return parsed;
}

async function requestChunk(
  stops: Stop[],
  fetcher: typeof fetch
): Promise<{ distance: number; duration: number; path: Array<[number, number]> }> {
  const coordinates = stops.map((stop) => `${stop.lon},${stop.lat}`).join(';');
  const params = new URLSearchParams({
    overview: 'full',
    geometries: 'geojson',
    steps: 'false'
  });
  const response = await fetcher(
    `${OSRM_ENDPOINT}/route/v1/driving/${coordinates}?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error('Road routing is unavailable. Check your connection and try again.');
  }

  const payload = (await response.json()) as OsrmResponse;
  const route = payload.routes?.[0];
  const points = route?.geometry?.coordinates;
  if (
    payload.code !== 'Ok' ||
    !route ||
    !Number.isFinite(route.distance) ||
    !Number.isFinite(route.duration) ||
    !Array.isArray(points) ||
    points.length < 2
  ) {
    throw new Error('A driving route could not be found between these stops.');
  }

  return {
    distance: route.distance as number,
    duration: route.duration as number,
    path: toLatLon(points)
  };
}

export async function buildRoute(
  stops: Stop[],
  roundTrip: boolean,
  fetcher: typeof fetch = globalThis.fetch.bind(globalThis)
): Promise<RouteResult> {
  if (stops.length < 2) {
    throw new Error('Add at least two stops to build a route.');
  }
  if (stops.some((stop) => !Number.isFinite(stop.lat) || !Number.isFinite(stop.lon))) {
    throw new Error('One of the stops has invalid coordinates.');
  }

  const coordinates = roundTrip ? [...stops, stops[0]] : stops;
  const path: Array<[number, number]> = [];
  let distanceMeters = 0;
  let durationSeconds = 0;

  for (let start = 0; start < coordinates.length - 1; start += MAX_COORDINATES_PER_REQUEST - 1) {
    const chunk = coordinates.slice(start, start + MAX_COORDINATES_PER_REQUEST);
    const result = await requestChunk(chunk, fetcher);
    distanceMeters += result.distance;
    durationSeconds += result.duration;
    path.push(...result.path.slice(path.length === 0 ? 0 : 1));
  }

  return {
    stopIds: stops.map((stop) => stop.id),
    roundTrip,
    distanceMeters,
    durationSeconds,
    path
  };
}

export async function buildLegRoute(
  origin: { lat: number; lon: number },
  destination: { lat: number; lon: number },
  fetcher: typeof fetch = globalThis.fetch.bind(globalThis)
): Promise<RouteLeg> {
  if (
    !Number.isFinite(origin.lat) ||
    !Number.isFinite(origin.lon) ||
    !Number.isFinite(destination.lat) ||
    !Number.isFinite(destination.lon)
  ) {
    throw new Error('Cannot build a route from invalid coordinates.');
  }

  const coordinates = `${origin.lon},${origin.lat};${destination.lon},${destination.lat}`;
  const params = new URLSearchParams({
    overview: 'full',
    geometries: 'geojson',
    steps: 'true'
  });
  const response = await fetcher(
    `${OSRM_ENDPOINT}/route/v1/driving/${coordinates}?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error('Road routing is unavailable. Check your connection and try again.');
  }

  const payload = (await response.json()) as OsrmResponse;
  const route = payload.routes?.[0];
  const points = route?.geometry?.coordinates;
  const leg = route?.legs?.[0];
  if (
    payload.code !== 'Ok' ||
    !route ||
    !Number.isFinite(route.distance) ||
    !Number.isFinite(route.duration) ||
    !Array.isArray(points) ||
    points.length < 2 ||
    !leg
  ) {
    throw new Error('A driving route could not be found to this destination.');
  }

  const steps = parseSteps(leg.steps);
  if (steps.length === 0) {
    throw new Error('The routing service returned no turn-by-turn directions.');
  }

  return {
    distanceMeters: route.distance as number,
    durationSeconds: route.duration as number,
    path: toLatLon(points),
    steps
  };
}
