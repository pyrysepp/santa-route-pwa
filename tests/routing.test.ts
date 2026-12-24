import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildRoute } from '../src/routing';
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
