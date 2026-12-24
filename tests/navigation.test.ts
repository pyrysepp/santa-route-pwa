import { describe, expect, it } from 'vitest';
import { directionsUrl } from '../src/navigation';
import type { Stop } from '../src/types';

const origin: Stop = { id: 'a', address: 'A', lat: 51.5, lon: -0.12 };
const destination: Stop = { id: 'b', address: 'B', lat: 48.85, lon: 2.35 };

describe('directionsUrl', () => {
  it('uses the current location for the first Apple Maps leg', () => {
    const url = new URL(directionsUrl(destination, null, 'apple'));
    expect(url.origin).toBe('https://maps.apple.com');
    expect(url.searchParams.get('saddr')).toBe('Current Location');
    expect(url.searchParams.get('daddr')).toBe('48.85,2.35');
    expect(url.searchParams.get('dirflg')).toBe('d');
  });

  it('includes both endpoints for later Google Maps legs', () => {
    const url = new URL(directionsUrl(destination, origin, 'google'));
    expect(url.origin).toBe('https://www.google.com');
    expect(url.searchParams.get('api')).toBe('1');
    expect(url.searchParams.get('origin')).toBe('51.5,-0.12');
    expect(url.searchParams.get('destination')).toBe('48.85,2.35');
    expect(url.searchParams.get('travelmode')).toBe('driving');
  });
});
