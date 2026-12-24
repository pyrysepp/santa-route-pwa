import type { Stop } from './types';

export type NavigationProvider = 'apple' | 'google';

function coordinates(stop: Stop): string {
  return `${stop.lat},${stop.lon}`;
}

export function directionsUrl(
  destination: Stop,
  origin: Stop | null,
  provider: NavigationProvider
): string {
  if (provider === 'apple') {
    const params = new URLSearchParams({
      saddr: origin ? coordinates(origin) : 'Current Location',
      daddr: coordinates(destination),
      dirflg: 'd'
    });
    return `https://maps.apple.com/?${params.toString()}`;
  }

  const params = new URLSearchParams({
    api: '1',
    destination: coordinates(destination),
    travelmode: 'driving'
  });
  if (origin) {
    params.set('origin', coordinates(origin));
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
