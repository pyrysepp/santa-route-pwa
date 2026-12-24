import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildLegRoute, buildRoute } from '../src/routing';
import type { Stop } from '../src/types';

afterEach(() => {
  vi.unstubAllGlobals();
});

function stop(index: number): Stop {
  return {
    id: `stop-${index}`,
    address: `Stop ${index}`,
    lat: 40 + index / 1000,
    lon: -3 - index / 1000
  };
}

function routingFetcher(requests: string[]): typeof fetch {
  return async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    requests.push(url);
    const coordinateList = url.split('/driving/')[1].split('?')[0];
    const coordinates = coordinateList.split(';').map((pair) => pair.split(',').map(Number));
    return new Response(
      JSON.stringify({
        code: 'Ok',
        routes: [
          {
            distance: 100,
            duration: 60,
            geometry: { coordinates }
          }
        ]
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };
}

describe('buildRoute', () => {
  it('batches long routes without dropping the connecting leg', async () => {
    const stops = Array.from({ length: 26 }, (_, index) => stop(index));
    const requests: string[] = [];
    const route = await buildRoute(stops, false, routingFetcher(requests));
    expect(requests).toHaveLength(2);
    expect(route.distanceMeters).toBe(200);
    expect(route.durationSeconds).toBe(120);
    expect(route.path).toHaveLength(26);
    expect(route.stopIds).toEqual(stops.map((item) => item.id));
  });

  it('adds the starting point to a round trip', async () => {
    const stops = [stop(0), stop(1)];
    const requests: string[] = [];
    const route = await buildRoute(stops, true, routingFetcher(requests));
    expect(requests).toHaveLength(1);
    expect(requests[0].split('/driving/')[1].split('?')[0].split(';')).toHaveLength(3);
    expect(route.path[0]).toEqual(route.path[route.path.length - 1]);
    expect(route.roundTrip).toBe(true);
  });

  it('calls the default fetch with globalThis as its receiver', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      async function (this: unknown, input: RequestInfo | URL): Promise<Response> {
        calls += 1;
        if (this !== globalThis) {
          throw new Error('Can only call Window.fetch on instances of Window');
        }
        return routingFetcher([])(input);
      }
    );

    const route = await buildRoute([stop(0), stop(1)], false);
    expect(calls).toBe(1);
    expect(route.path).toHaveLength(2);
  });

  it('requires at least two stops', async () => {
    await expect(buildRoute([stop(0)], false)).rejects.toThrow('at least two stops');
  });
});

function legResponse(steps: unknown[] | null): unknown {
  return {
    code: 'Ok',
    routes: [
      {
        distance: 300,
        duration: 60,
        geometry: {
          coordinates: [
            [-3, 40],
            [-3.001, 40.001],
            [-3.002, 40.002]
          ]
        },
        legs: [
          {
            distance: 300,
            duration: 60,
            steps:
              steps === null
                ? []
                : steps
          }
        ]
      }
    ]
  };
}

const validSteps = [
  {
    distance: 200,
    duration: 40,
    name: 'Main Street',
    geometry: { coordinates: [[-3, 40], [-3.001, 40.001]] },
    maneuver: { type: 'depart', modifier: 'north', location: [-3, 40] }
  },
  {
    distance: 100,
    duration: 20,
    name: 'Oak Avenue',
    geometry: { coordinates: [[-3.001, 40.001], [-3.002, 40.002]] },
    maneuver: { type: 'turn', modifier: 'right', location: [-3.001, 40.001] }
  },
  {
    distance: 0,
    duration: 0,
    name: '',
    geometry: { coordinates: [[-3.002, 40.002]] },
    maneuver: { type: 'arrive', location: [-3.002, 40.002] }
  }
];

function legFetcher(payload: unknown, requests: string[]): typeof fetch {
  return async (input: RequestInfo | URL): Promise<Response> => {
    requests.push(String(input));
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  };
}

describe('buildLegRoute', () => {
  const origin = { lat: 40, lon: -3 };
  const destination = { lat: 40.002, lon: -3.002 };

  it('requests turn-by-turn steps for the leg', async () => {
    const requests: string[] = [];
    await buildLegRoute(origin, destination, legFetcher(legResponse(validSteps), requests));
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain('steps=true');
    expect(requests[0]).toContain('/driving/-3,40;-3.002,40.002?');
  });

  it('parses steps with flipped coordinates and maneuver details', async () => {
    const leg = await buildLegRoute(
      origin,
      destination,
      legFetcher(legResponse(validSteps), [])
    );
    expect(leg.distanceMeters).toBe(300);
    expect(leg.durationSeconds).toBe(60);
    expect(leg.path).toEqual([
      [40, -3],
      [40.001, -3.001],
      [40.002, -3.002]
    ]);
    expect(leg.steps).toHaveLength(3);

    const [depart, turn, arrive] = leg.steps;
    expect(depart.maneuverType).toBe('depart');
    expect(depart.maneuverModifier).toBe('north');
    expect(depart.name).toBe('Main Street');
    expect(depart.location).toEqual([40, -3]);
    expect(depart.path).toEqual([
      [40, -3],
      [40.001, -3.001]
    ]);

    expect(turn.maneuverType).toBe('turn');
    expect(turn.maneuverModifier).toBe('right');
    expect(turn.name).toBe('Oak Avenue');

    expect(arrive.maneuverType).toBe('arrive');
    expect(arrive.maneuverModifier).toBeNull();
    expect(arrive.location).toEqual([40.002, -3.002]);
  });

  it('skips malformed steps but keeps valid ones', async () => {
    const steps: unknown[] = [...validSteps];
    steps.splice(1, 0, { distance: 10, duration: 5, geometry: { coordinates: [] } });
    const leg = await buildLegRoute(origin, destination, legFetcher(legResponse(steps), []));
    expect(leg.steps).toHaveLength(3);
    expect(leg.steps.map((step) => step.maneuverType)).toEqual(['depart', 'turn', 'arrive']);
  });

  it('throws when no steps are returned', async () => {
    await expect(
      buildLegRoute(origin, destination, legFetcher(legResponse(null), []))
    ).rejects.toThrow('no turn-by-turn directions');
  });

  it('throws when the route cannot be found', async () => {
    const payload = { code: 'NoRoute', routes: [] };
    await expect(
      buildLegRoute(origin, destination, legFetcher(payload, []))
    ).rejects.toThrow('could not be found');
  });

  it('throws when the routing service is unavailable', async () => {
    const fetcher = async (): Promise<Response> => new Response('nope', { status: 503 });
    await expect(buildLegRoute(origin, destination, fetcher)).rejects.toThrow(
      'unavailable'
    );
  });

  it('rejects invalid coordinates', async () => {
    await expect(
      buildLegRoute({ lat: Number.NaN, lon: -3 }, destination, legFetcher(legResponse(validSteps), []))
    ).rejects.toThrow('invalid coordinates');
  });
});
