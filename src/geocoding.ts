export interface GeocodedAddress {
  address: string;
  lat: number;
  lon: number;
}

interface NominatimResult {
  display_name?: string;
  lat?: string;
  lon?: string;
}

export class NominatimGeocoder {
  private lastRequestAt = Number.NEGATIVE_INFINITY;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly fetcher: typeof fetch = globalThis.fetch.bind(globalThis),
    private readonly minimumIntervalMs = 1100
  ) {}

  geocode(address: string): Promise<GeocodedAddress> {
    const query = address.trim();
    if (!query) {
      return Promise.reject(new Error('Enter an address first.'));
    }

    const result = this.queue.then(() => this.request(query));
    this.queue = result.then(
      () => undefined,
      () => undefined
    );
    return result;
  }

  private async request(query: string): Promise<GeocodedAddress> {
    const elapsed = Date.now() - this.lastRequestAt;
    const wait = Math.max(0, this.minimumIntervalMs - elapsed);
    if (wait > 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, wait));
    }
    this.lastRequestAt = Date.now();

    const params = new URLSearchParams({
      format: 'jsonv2',
      limit: '1',
      q: query
    });
    const response = await this.fetcher(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
      { headers: { Accept: 'application/json' } }
    );

    if (!response.ok) {
      throw new Error('Address search is unavailable. Check your connection and try again.');
    }

    const results = (await response.json()) as NominatimResult[];
    if (!Array.isArray(results) || results.length === 0) {
      throw new Error('No matching address was found. Try adding a town or postal code.');
    }

    const match = results[0];
    const lat = Number(match.lat);
    const lon = Number(match.lon);
    if (!match.display_name || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new Error('The address service returned an invalid result. Please try again.');
    }

    return { address: match.display_name, lat, lon };
  }
}
