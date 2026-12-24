import { describe, expect, it } from 'vitest';
import { distanceMeters, optimizeStopOrder } from '../src/route-optimization';
import type { Stop } from '../src/types';

function stop(id: string, lat: number, lon: number): Stop {
  return { id, address: id, lat, lon };
}

function routeCost(stops: Stop[], roundTrip: boolean): number {
  let total = 0;
  for (let index = 0; index < stops.length - 1; index += 1) {
    total += distanceMeters(stops[index], stops[index + 1]);
  }
  if (roundTrip && stops.length > 1) {
    total += distanceMeters(stops[stops.length - 1], stops[0]);
  }
  return total;
}

describe('optimizeStopOrder', () => {
  it('returns a copy when there are fewer than three stops', () => {
    const stops = [stop('a', 0, 0), stop('b', 1, 1)];
    const result = optimizeStopOrder(stops);
    expect(result).toEqual(stops);
    expect(result).not.toBe(stops);
  });

  it('keeps the first stop fixed and orders a line efficiently', () => {
    const stops = [
      stop('a', 0, 0),
      stop('b', 0, 3),
      stop('c', 0, 1),
      stop('d', 0, 2)
    ];
    const original = [...stops];
    const result = optimizeStopOrder(stops);
    expect(result.map((item) => item.id)).toEqual(['a', 'c', 'd', 'b']);
    expect(stops).toEqual(original);
  });

  it('does not increase the estimated round-trip distance', () => {
    const stops = [
      stop('a', 0, 0),
      stop('b', 0, 4),
      stop('c', 3, 4),
      stop('d', 3, 0),
      stop('e', 1.5, 2)
    ];
    const result = optimizeStopOrder(stops, true);
    expect(result[0].id).toBe('a');
    expect(result.map((item) => item.id).sort()).toEqual(stops.map((item) => item.id).sort());
    expect(routeCost(result, true)).toBeLessThanOrEqual(routeCost(stops, true));
  });
});
