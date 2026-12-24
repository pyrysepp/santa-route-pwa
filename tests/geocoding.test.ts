import { afterEach, describe, expect, it, vi } from 'vitest';
import { NominatimGeocoder } from '../src/geocoding';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('NominatimGeocoder', () => {
  it('calls the default fetch with globalThis as its receiver', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      async function (this: unknown, _input: RequestInfo | URL): Promise<Response> {
        calls += 1;
        if (this !== globalThis) {
          throw new Error('Can only call Window.fetch on instances of Window');
        }
        return new Response(
          JSON.stringify([{ display_name: 'Test address', lat: '40', lon: '-3' }]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
    );

    const geocoder = new NominatimGeocoder(undefined, 0);
    await expect(geocoder.geocode('Test')).resolves.toEqual({
      address: 'Test address',
      lat: 40,
      lon: -3
    });
    expect(calls).toBe(1);
  });
});
