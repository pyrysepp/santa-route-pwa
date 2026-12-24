export interface DriverPosition {
  lat: number;
  lon: number;
  accuracy: number;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

export type PositionListener = (position: DriverPosition) => void;
export type PositionErrorListener = (message: string) => void;

export interface PositionWatch {
  stop: () => void;
}

function toDriverPosition(coords: GeolocationCoordinates, timestamp: number): DriverPosition {
  return {
    lat: coords.latitude,
    lon: coords.longitude,
    accuracy: coords.accuracy,
    heading: coords.heading,
    speed: coords.speed,
    timestamp
  };
}

function errorMessage(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Location permission was denied. Enable it in your browser settings to navigate.';
    case error.POSITION_UNAVAILABLE:
      return 'Your current location is unavailable. Check your GPS signal.';
    case error.TIMEOUT:
      return 'Timed out while finding your location. Try again.';
    default:
      return 'Could not determine your location.';
  }
}

export function isGeolocationAvailable(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

export function getCurrentPosition(): Promise<DriverPosition> {
  if (!isGeolocationAvailable()) {
    return Promise.reject(new Error('Location is not available on this device.'));
  }
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(toDriverPosition(position.coords, position.timestamp)),
      (error) => reject(new Error(errorMessage(error))),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
  });
}

export function watchDriverPosition(
  onPosition: PositionListener,
  onError: PositionErrorListener
): PositionWatch | null {
  if (!isGeolocationAvailable()) {
    onError('Location is not available on this device.');
    return null;
  }
  const watchId = navigator.geolocation.watchPosition(
    (position) => onPosition(toDriverPosition(position.coords, position.timestamp)),
    (error) => onError(errorMessage(error)),
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 }
  );
  return {
    stop: () => navigator.geolocation.clearWatch(watchId)
  };
}
