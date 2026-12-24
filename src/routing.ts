import type { RouteResult, Stop } from './types';

const OSRM_ENDPOINT = 'https://router.project-osrm.org';
const MAX_COORDINATES_PER_REQUEST = 25;

interface OsrmRoute {
  distance?: number;
  duration?: number;
  geometry?: {
    coordinates?: Array<[number, number]>;
  };
}

interface OsrmResponse {
  code?: string;
  message?: string;
  routes?: OsrmRoute[];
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
    path: points.map(([lon, lat]) => {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        throw new Error('The routing service returned an invalid route.');
      }
      return [lat, lon];
    })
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
