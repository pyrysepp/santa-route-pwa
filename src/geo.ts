const EARTH_RADIUS_METERS = 6_371_000;

export type LatLon = [number, number];

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

export function haversineMeters(a: LatLon, b: LatLon): number {
  const lat1 = toRadians(a[0]);
  const lat2 = toRadians(b[0]);
  const deltaLat = lat2 - lat1;
  const deltaLon = toRadians(b[1] - a[1]);
  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(haversine));
}

export function pathLengthMeters(path: LatLon[]): number {
  let total = 0;
  for (let index = 0; index < path.length - 1; index += 1) {
    total += haversineMeters(path[index], path[index + 1]);
  }
  return total;
}

export interface PathProjection {
  distanceAlongMeters: number;
  distanceFromPathMeters: number;
  segmentIndex: number;
}

function toLocalMeters(origin: LatLon, point: LatLon): { x: number; y: number } {
  const x =
    toRadians(point[1] - origin[1]) * EARTH_RADIUS_METERS * Math.cos(toRadians(origin[0]));
  const y = toRadians(point[0] - origin[0]) * EARTH_RADIUS_METERS;
  return { x, y };
}

export function projectOntoPath(point: LatLon, path: LatLon[]): PathProjection {
  if (path.length === 0) {
    return { distanceAlongMeters: 0, distanceFromPathMeters: Number.POSITIVE_INFINITY, segmentIndex: -1 };
  }
  if (path.length === 1) {
    return {
      distanceAlongMeters: 0,
      distanceFromPathMeters: haversineMeters(point, path[0]),
      segmentIndex: 0
    };
  }

  let bestDistance = Number.POSITIVE_INFINITY;
  let bestAlong = 0;
  let bestSegment = 0;
  let traversed = 0;

  for (let index = 0; index < path.length - 1; index += 1) {
    const a = path[index];
    const b = path[index + 1];
    const segmentLength = haversineMeters(a, b);
    const origin = a;
    const p = toLocalMeters(origin, point);
    const ax = 0;
    const ay = 0;
    const bxLocal = toLocalMeters(origin, b);
    const dx = bxLocal.x - ax;
    const dy = bxLocal.y - ay;
    const lengthSquared = dx * dx + dy * dy;
    let t = 0;
    if (lengthSquared > 0) {
      t = ((p.x - ax) * dx + (p.y - ay) * dy) / lengthSquared;
      t = Math.max(0, Math.min(1, t));
    }
    const projX = ax + t * dx;
    const projY = ay + t * dy;
    const distance = Math.hypot(p.x - projX, p.y - projY);

    if (distance < bestDistance) {
      bestDistance = distance;
      bestAlong = traversed + t * segmentLength;
      bestSegment = index;
    }
    traversed += segmentLength;
  }

  return {
    distanceAlongMeters: bestAlong,
    distanceFromPathMeters: bestDistance,
    segmentIndex: bestSegment
  };
}
