import { describe, expect, it } from 'vitest';
import { haversineMeters, pathLengthMeters, projectOntoPath, type LatLon } from '../src/geo';

const ONE_DEGREE_METERS = 111_194.93;

describe('haversineMeters', () => {
  it('returns zero for identical points', () => {
    expect(haversineMeters([10, 20], [10, 20])).toBe(0);
  });

  it('measures one degree of latitude', () => {
    expect(haversineMeters([0, 0], [1, 0])).toBeCloseTo(ONE_DEGREE_METERS, 0);
  });

  it('measures one degree of longitude at the equator', () => {
    expect(haversineMeters([0, 0], [0, 1])).toBeCloseTo(ONE_DEGREE_METERS, 0);
  });

  it('is symmetric', () => {
    const a: LatLon = [40.4, -3.7];
    const b: LatLon = [48.85, 2.35];
    expect(haversineMeters(a, b)).toBeCloseTo(haversineMeters(b, a), 6);
  });
});

describe('pathLengthMeters', () => {
  it('returns zero for empty and single-point paths', () => {
    expect(pathLengthMeters([])).toBe(0);
    expect(pathLengthMeters([[3, 4]])).toBe(0);
  });

  it('sums consecutive segments', () => {
    const path: LatLon[] = [
      [0, 0],
      [0, 1],
      [0, 2]
    ];
    expect(pathLengthMeters(path)).toBeCloseTo(2 * ONE_DEGREE_METERS, 0);
  });
});

describe('projectOntoPath', () => {
  it('handles an empty path', () => {
    const result = projectOntoPath([0, 0], []);
    expect(result.segmentIndex).toBe(-1);
    expect(result.distanceFromPathMeters).toBe(Number.POSITIVE_INFINITY);
  });

  it('handles a single-point path', () => {
    const result = projectOntoPath([6, 5], [[5, 5]]);
    expect(result.distanceAlongMeters).toBe(0);
    expect(result.distanceFromPathMeters).toBeCloseTo(ONE_DEGREE_METERS, 0);
  });

  it('projects a point onto the middle of a straight path', () => {
    const path: LatLon[] = [
      [0, 0],
      [0, 2]
    ];
    const result = projectOntoPath([0, 1], path);
    expect(result.distanceFromPathMeters).toBeCloseTo(0, 1);
    expect(result.distanceAlongMeters).toBeCloseTo(ONE_DEGREE_METERS, 0);
    expect(result.segmentIndex).toBe(0);
  });

  it('measures the perpendicular distance for an off-path point', () => {
    const path: LatLon[] = [
      [0, 0],
      [0, 2]
    ];
    const result = projectOntoPath([0.01, 1], path);
    expect(result.distanceFromPathMeters).toBeCloseTo(ONE_DEGREE_METERS / 100, 0);
    expect(result.distanceAlongMeters).toBeCloseTo(ONE_DEGREE_METERS, 0);
  });

  it('clamps to the end of the path', () => {
    const path: LatLon[] = [
      [0, 0],
      [0, 2]
    ];
    const result = projectOntoPath([0, 5], path);
    expect(result.distanceAlongMeters).toBeCloseTo(2 * ONE_DEGREE_METERS, 0);
    expect(result.distanceFromPathMeters).toBeCloseTo(3 * ONE_DEGREE_METERS, 0);
  });

  it('clamps to the start of the path', () => {
    const path: LatLon[] = [
      [0, 0],
      [0, 2]
    ];
    const result = projectOntoPath([0, -3], path);
    expect(result.distanceAlongMeters).toBeCloseTo(0, 1);
    expect(result.distanceFromPathMeters).toBeCloseTo(3 * ONE_DEGREE_METERS, 0);
  });
});
