export interface Stop {
  id: string;
  address: string;
  lat: number;
  lon: number;
  kidsCount?: number;
  kidsDetails?: string;
  notes?: string;
}

export interface RouteResult {
  stopIds: string[];
  roundTrip: boolean;
  distanceMeters: number;
  durationSeconds: number;
  path: Array<[number, number]>;
}

export interface RouteStep {
  maneuverType: string;
  maneuverModifier: string | null;
  name: string;
  distanceMeters: number;
  durationSeconds: number;
  location: [number, number];
  path: Array<[number, number]>;
}

export interface RouteLeg {
  distanceMeters: number;
  durationSeconds: number;
  path: Array<[number, number]>;
  steps: RouteStep[];
}

export interface PersistedState {
  version: 1;
  stops: Stop[];
  activeStopIndex: number;
  roundTrip: boolean;
  route: RouteResult | null;
}
