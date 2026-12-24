import * as L from 'leaflet';
import { formatDistance, formatDuration } from './format';
import { formatManeuverDistance, maneuverGuidance } from './guidance';
import { pathLengthMeters, projectOntoPath, type LatLon } from './geo';
import {
  getCurrentPosition,
  watchDriverPosition,
  type DriverPosition,
  type PositionWatch
} from './geolocation';
import { buildLegRoute } from './routing';
import type { RouteLeg, Stop } from './types';

const OFF_ROUTE_THRESHOLD_METERS = 50;
const MANEUVER_PASSED_THRESHOLD_METERS = 8;

export interface NavigationDestination {
  stop: Stop;
  label: string;
}

export interface NavigationCallbacks {
  getDestination: () => NavigationDestination | null;
  onStopReached: () => void;
  onExit: () => void;
}

interface LegProgress {
  nextStepIndex: number;
  distanceToManeuverMeters: number;
  remainingDistanceMeters: number;
  remainingDurationSeconds: number;
  offRoute: boolean;
  arrived: boolean;
}

export class NavigationView {
  private overlay: HTMLDivElement | null = null;
  private map: L.Map | null = null;
  private routeLayer: L.LayerGroup | null = null;
  private positionMarker: L.Marker | null = null;
  private accuracyCircle: L.Circle | null = null;
  private destinationMarker: L.Marker | null = null;
  private watch: PositionWatch | null = null;

  private leg: RouteLeg | null = null;
  private maneuverPositions: number[] = [];
  private pathTotalMeters = 0;
  private lastPosition: DriverPosition | null = null;
  private following = true;
  private active = false;
  private offRouteNotified = false;

  private bannerIcon!: HTMLElement;
  private bannerDistance!: HTMLElement;
  private bannerInstruction!: HTMLElement;
  private destinationName!: HTMLElement;
  private etaValue!: HTMLElement;
  private remainingValue!: HTMLElement;
  private statusLine!: HTMLElement;
  private markReachedButton!: HTMLButtonElement;
  private recenterButton!: HTMLButtonElement;

  constructor(private readonly callbacks: NavigationCallbacks) {}

  async start(): Promise<void> {
    if (this.active) {
      return;
    }
    this.active = true;
    this.following = true;
    this.buildOverlay();
    this.setStatus('Finding your location…');

    let position: DriverPosition;
    try {
      position = await getCurrentPosition();
    } catch (error) {
      this.setStatus(error instanceof Error ? error.message : 'Could not find your location.', true);
      return;
    }

    this.lastPosition = position;
    const destination = this.callbacks.getDestination();
    if (!destination) {
      this.showComplete();
      return;
    }
    await this.loadLeg(position, destination);
    if (!this.active) {
      return;
    }
    this.startWatching();
  }

  stop(): void {
    this.active = false;
    this.watch?.stop();
    this.watch = null;
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    this.routeLayer = null;
    this.positionMarker = null;
    this.accuracyCircle = null;
    this.destinationMarker = null;
    this.overlay?.remove();
    this.overlay = null;
    this.leg = null;
    this.lastPosition = null;
  }

  private buildOverlay(): void {
    const overlay = document.createElement('div');
    overlay.className = 'navigation-view';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Turn-by-turn navigation');
    overlay.innerHTML = `
      <div class="nav-banner" data-nav="banner">
        <span class="nav-banner-icon" data-nav="banner-icon" aria-hidden="true">⬆️</span>
        <div class="nav-banner-text">
          <strong class="nav-banner-distance" data-nav="banner-distance"></strong>
          <span class="nav-banner-instruction" data-nav="banner-instruction"></span>
        </div>
      </div>
      <p class="nav-status" data-nav="status" role="status" aria-live="polite"></p>
      <div class="nav-map" data-nav="map" role="application" aria-label="Navigation map"></div>
      <div class="nav-bottom">
        <div class="nav-trip">
          <div class="nav-trip-eta">
            <strong data-nav="eta"></strong>
            <span data-nav="remaining"></span>
          </div>
          <div class="nav-trip-destination">
            <span>Destination</span>
            <strong data-nav="destination"></strong>
          </div>
        </div>
        <div class="nav-actions">
          <button type="button" class="button secondary" data-nav="recenter">Recenter</button>
          <button type="button" class="button secondary" data-nav="exit">Exit</button>
          <button type="button" class="button primary" data-nav="mark-reached">Mark as reached</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    this.overlay = overlay;

    const query = <T extends HTMLElement>(name: string): T => {
      const match = overlay.querySelector<T>(`[data-nav="${name}"]`);
      if (!match) {
        throw new Error(`Missing navigation element: ${name}`);
      }
      return match;
    };

    this.bannerIcon = query('banner-icon');
    this.bannerDistance = query('banner-distance');
    this.bannerInstruction = query('banner-instruction');
    this.destinationName = query('destination');
    this.etaValue = query('eta');
    this.remainingValue = query('remaining');
    this.statusLine = query('status');
    this.markReachedButton = query<HTMLButtonElement>('mark-reached');
    this.recenterButton = query<HTMLButtonElement>('recenter');

    query<HTMLButtonElement>('exit').addEventListener('click', () => this.handleExit());
    this.recenterButton.addEventListener('click', () => this.recenter());
    this.markReachedButton.addEventListener('click', () => void this.handleMarkReached());

    const mapElement = query<HTMLDivElement>('map');
    this.map = L.map(mapElement, {
      zoomControl: false,
      attributionControl: true
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(this.map);
    this.routeLayer = L.layerGroup().addTo(this.map);
    const initial = this.lastPosition;
    this.map.setView(initial ? [initial.lat, initial.lon] : [30, 0], initial ? 16 : 2);
    this.map.on('dragstart', () => {
      this.following = false;
    });
    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  private async loadLeg(origin: DriverPosition, destination: NavigationDestination): Promise<void> {
    this.setStatus('Building the route…');
    this.markReachedButton.disabled = true;
    let leg: RouteLeg;
    try {
      leg = await buildLegRoute(
        { lat: origin.lat, lon: origin.lon },
        { lat: destination.stop.lat, lon: destination.stop.lon }
      );
    } catch (error) {
      this.setStatus(
        error instanceof Error ? error.message : 'Could not build the route.', true
      );
      return;
    }
    if (!this.active) {
      return;
    }

    this.leg = leg;
    this.pathTotalMeters = pathLengthMeters(leg.path);
    this.maneuverPositions = this.computeManeuverPositions(leg);
    this.offRouteNotified = false;
    this.destinationName.textContent = destination.label;
    this.markReachedButton.disabled = false;
    this.setStatus('');

    this.drawLeg(leg, destination.stop);
    this.updatePosition(origin);
  }

  private computeManeuverPositions(leg: RouteLeg): number[] {
    const positions: number[] = [];
    let last = 0;
    for (const step of leg.steps) {
      const projection = projectOntoPath(step.location, leg.path);
      const along = Math.max(projection.distanceAlongMeters, last);
      positions.push(along);
      last = along;
    }
    return positions;
  }

  private drawLeg(leg: RouteLeg, destination: Stop): void {
    if (!this.map || !this.routeLayer) {
      return;
    }
    this.routeLayer.clearLayers();
    L.polyline(leg.path as LatLon[], {
      color: '#b91c1c',
      weight: 6,
      opacity: 0.85
    }).addTo(this.routeLayer);

    if (this.destinationMarker) {
      this.destinationMarker.remove();
    }
    this.destinationMarker = L.marker([destination.lat, destination.lon], {
      icon: L.divIcon({
        className: 'nav-destination-marker',
        html: '🎯',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      })
    }).addTo(this.map);

    const start = leg.path[0];
    this.map.setView(start, 16);
  }

  private startWatching(): void {
    this.watch?.stop();
    this.watch = watchDriverPosition(
      (position) => {
        this.lastPosition = position;
        this.updatePosition(position);
      },
      (message) => this.setStatus(message, true)
    );
  }

  private updatePosition(position: DriverPosition): void {
    if (!this.map || !this.leg) {
      return;
    }
    const latLon: LatLon = [position.lat, position.lon];

    if (!this.positionMarker) {
      this.positionMarker = L.marker(latLon, {
        icon: L.divIcon({
          className: 'nav-position-marker',
          html: '<span class="nav-position-dot"></span>',
          iconSize: [22, 22],
          iconAnchor: [11, 11]
        }),
        zIndexOffset: 1000
      }).addTo(this.map);
      this.accuracyCircle = L.circle(latLon, {
        radius: position.accuracy,
        color: '#2563eb',
        weight: 1,
        opacity: 0.4,
        fillColor: '#2563eb',
        fillOpacity: 0.12
      }).addTo(this.map);
    } else {
      this.positionMarker.setLatLng(latLon);
      this.accuracyCircle?.setLatLng(latLon).setRadius(position.accuracy);
    }

    if (this.following) {
      this.map.panTo(latLon, { animate: true });
    }

    const progress = this.computeProgress(latLon);
    this.renderProgress(progress);
  }

  private computeProgress(point: LatLon): LegProgress {
    const leg = this.leg as RouteLeg;
    const projection = projectOntoPath(point, leg.path);
    const along = projection.distanceAlongMeters;
    const remainingDistance = Math.max(0, this.pathTotalMeters - along);
    const remainingDuration =
      this.pathTotalMeters > 0
        ? (leg.durationSeconds * remainingDistance) / this.pathTotalMeters
        : 0;
    const offRoute = projection.distanceFromPathMeters > OFF_ROUTE_THRESHOLD_METERS;

    let nextStepIndex = -1;
    for (let index = 0; index < this.maneuverPositions.length; index += 1) {
      if (this.maneuverPositions[index] > along + MANEUVER_PASSED_THRESHOLD_METERS) {
        nextStepIndex = index;
        break;
      }
    }

    const arrived = nextStepIndex === -1;
    const distanceToManeuver = arrived
      ? 0
      : Math.max(0, this.maneuverPositions[nextStepIndex] - along);

    return {
      nextStepIndex,
      distanceToManeuverMeters: distanceToManeuver,
      remainingDistanceMeters: remainingDistance,
      remainingDurationSeconds: remainingDuration,
      offRoute,
      arrived
    };
  }

  private renderProgress(progress: LegProgress): void {
    const leg = this.leg as RouteLeg;

    if (progress.arrived) {
      this.bannerIcon.textContent = '🏁';
      this.bannerDistance.textContent = '';
      this.bannerInstruction.textContent = 'Arrive at your destination';
    } else {
      const step = leg.steps[progress.nextStepIndex];
      const guidance = maneuverGuidance(step.maneuverType, step.maneuverModifier, step.name);
      this.bannerIcon.textContent = guidance.icon;
      this.bannerDistance.textContent = formatManeuverDistance(progress.distanceToManeuverMeters);
      this.bannerInstruction.textContent = guidance.instruction;
    }

    this.etaValue.textContent = formatDuration(progress.remainingDurationSeconds);
    this.remainingValue.textContent = formatDistance(progress.remainingDistanceMeters);

    const showOffRoute = progress.offRoute && !progress.arrived;
    if (showOffRoute && !this.offRouteNotified) {
      this.setStatus('You seem off the route. Recenter or keep going to the destination.', true);
      this.offRouteNotified = true;
    } else if (!showOffRoute && this.offRouteNotified) {
      this.setStatus('');
      this.offRouteNotified = false;
    }
  }

  private recenter(): void {
    this.following = true;
    if (this.map && this.lastPosition) {
      this.map.panTo([this.lastPosition.lat, this.lastPosition.lon], { animate: true });
      this.map.setZoom(17);
    }
  }

  private async handleMarkReached(): Promise<void> {
    if (!this.active) {
      return;
    }
    this.callbacks.onStopReached();
    const next = this.callbacks.getDestination();
    if (!next) {
      this.showComplete();
      return;
    }
    const origin = this.lastPosition;
    if (!origin) {
      this.setStatus('Waiting for your location…');
      return;
    }
    await this.loadLeg(origin, next);
  }

  private showComplete(): void {
    this.watch?.stop();
    this.watch = null;
    this.bannerIcon.textContent = '🎅';
    this.bannerDistance.textContent = '';
    this.bannerInstruction.textContent = 'Route complete. Great driving!';
    this.etaValue.textContent = '';
    this.remainingValue.textContent = '';
    this.destinationName.textContent = '';
    this.markReachedButton.disabled = true;
    this.setStatus('Every stop has been reached.');
  }

  private handleExit(): void {
    const wasActive = this.active;
    this.stop();
    if (wasActive) {
      this.callbacks.onExit();
    }
  }

  private setStatus(message: string, isError = false): void {
    if (!this.statusLine) {
      return;
    }
    this.statusLine.textContent = message;
    this.statusLine.classList.toggle('error', isError);
  }
}
