import type { Stop } from './types';

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

export function distanceMeters(a: Stop, b: Stop): number {
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const deltaLat = lat2 - lat1;
  const deltaLon = toRadians(b.lon - a.lon);
  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(haversine));
}

function buildMatrix(stops: Stop[]): number[][] {
  return stops.map((a) => stops.map((b) => distanceMeters(a, b)));
}

function nearestNeighborOrder(matrix: number[][]): number[] {
  const order = [0];
  const remaining = new Set(matrix.map((_, index) => index).slice(1));

  while (remaining.size > 0) {
    const current = order[order.length - 1];
    let nearest = -1;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const candidate of remaining) {
      const candidateDistance = matrix[current][candidate];
      if (candidateDistance < nearestDistance) {
        nearest = candidate;
        nearestDistance = candidateDistance;
      }
    }

    order.push(nearest);
    remaining.delete(nearest);
  }

  return order;
}

function improveOrder(order: number[], matrix: number[][], roundTrip: boolean): number[] {
  const improved = [...order];
  const count = improved.length;

  for (let pass = 0; pass < 100; pass += 1) {
    let changed = false;

    for (let start = 1; start < count - 1; start += 1) {
      for (let end = start + 1; end < count; end += 1) {
        const hasExit = roundTrip || end < count - 1;
        const exit = roundTrip ? (end + 1) % count : end + 1;
        const before =
          matrix[improved[start - 1]][improved[start]] +
          (hasExit ? matrix[improved[end]][improved[exit]] : 0);
        const after =
          matrix[improved[start - 1]][improved[end]] +
          (hasExit ? matrix[improved[start]][improved[exit]] : 0);

        if (after + 0.001 < before) {
          const segment = improved.slice(start, end + 1).reverse();
          improved.splice(start, segment.length, ...segment);
          changed = true;
        }
      }
    }

    if (!changed) {
      break;
    }
  }

  return improved;
}

export function optimizeStopOrder(stops: Stop[], roundTrip = false): Stop[] {
  if (stops.length <= 2) {
    return [...stops];
  }

  const matrix = buildMatrix(stops);
  const order = improveOrder(nearestNeighborOrder(matrix), matrix, roundTrip);
  return order.map((index) => stops[index]);
}
