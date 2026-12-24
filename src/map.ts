import * as L from 'leaflet';
import type { RouteResult, Stop } from './types';

export class RouteMap {
  private readonly map: L.Map;
  private readonly markerLayer: L.LayerGroup;
  private readonly routeLayer: L.LayerGroup;

  constructor(element: HTMLElement) {
    this.map = L.map(element, { scrollWheelZoom: false }).setView([30, 0], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(this.map);
    this.markerLayer = L.layerGroup().addTo(this.map);
    this.routeLayer = L.layerGroup().addTo(this.map);
  }

  update(stops: Stop[], route: RouteResult | null): void {
    this.markerLayer.clearLayers();
    this.routeLayer.clearLayers();

    stops.forEach((stop, index) => {
      L.marker([stop.lat, stop.lon], {
        icon: L.divIcon({
          className: 'numbered-marker',
          html: `${index + 1}`,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        })
      }).addTo(this.markerLayer);
    });

    const points: L.LatLngExpression[] = stops.map((stop) => [stop.lat, stop.lon]);
    if (route && route.path.length > 1) {
      L.polyline(route.path, {
        color: '#b91c1c',
        weight: 5,
        opacity: 0.82
      }).addTo(this.routeLayer);
      points.push(...route.path);
    }

    if (points.length === 1) {
      this.map.setView(points[0], 15);
    } else if (points.length > 1) {
      this.map.fitBounds(L.latLngBounds(points), {
        padding: [28, 28],
        maxZoom: 16
      });
    } else {
      this.map.setView([30, 0], 2);
    }
  }
}
