import 'leaflet/dist/leaflet.css';
import './style.css';
import { registerSW } from 'virtual:pwa-register';
import { NominatimGeocoder } from './geocoding';
import { formatDistance, formatDuration } from './format';
import { RouteMap } from './map';
import { directionsUrl } from './navigation';
import { NavigationView, type NavigationDestination } from './navigation-view';
import { optimizeStopOrder } from './route-optimization';
import { buildRoute } from './routing';
import { loadState, saveState } from './storage';
import type { RouteResult } from './types';

function element<T extends HTMLElement>(selector: string): T {
  const match = document.querySelector<T>(selector);
  if (!match) {
    throw new Error(`Missing interface element: ${selector}`);
  }
  return match;
}

function escapeHtml(value: string): string {
  const replacements: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return value.replace(/[&<>"']/g, (character) => replacements[character]);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function createId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatKids(stop: { kidsCount?: number; kidsDetails?: string }): string {
  const parts: string[] = [];
  if (stop.kidsCount !== undefined && stop.kidsCount > 0) {
    parts.push(`${stop.kidsCount} ${stop.kidsCount === 1 ? 'kid' : 'kids'}`);
  }
  if (stop.kidsDetails?.trim()) {
    parts.push(stop.kidsDetails.trim());
  }
  return parts.join(' · ');
}

const app = element<HTMLDivElement>('#app');
app.innerHTML = `
  <div class="app-shell">
    <header class="hero">
      <div class="hero-content">
        <p class="eyebrow">Christmas Eve co-pilot</p>
        <h1><span aria-hidden="true">🎅</span> Santa Route</h1>
        <p>Add the addresses, put the stops in order, and keep every delivery moving.</p>
      </div>
    </header>
    <main class="layout">
      <div class="primary-column">
        <section class="card" aria-labelledby="add-heading">
          <h2 id="add-heading">1. Add addresses</h2>
          <form id="add-form">
            <label for="address-input">Address</label>
            <div class="input-row">
              <input id="address-input" name="address" type="text" placeholder="Street, town, postal code" autocomplete="off" maxlength="500" required />
              <button id="add-button" class="button primary" type="submit">Add stop</button>
            </div>
            <div class="kids-row">
              <div class="kids-count-field">
                <label for="kids-count-input">Kids <span class="optional">(optional)</span></label>
                <input id="kids-count-input" name="kidsCount" type="number" min="0" max="20" placeholder="0" />
              </div>
              <div class="kids-details-field">
                <label for="kids-details-input">Names &amp; ages <span class="optional">(optional)</span></label>
                <input id="kids-details-input" name="kidsDetails" type="text" placeholder="e.g. Emma (7), Liam (4)" autocomplete="off" maxlength="200" />
              </div>
            </div>
            <div class="notes-field">
              <label for="notes-input">Notes <span class="optional">(optional)</span></label>
              <input id="notes-input" name="notes" type="text" placeholder="e.g. Presents hidden in the hallway closet" autocomplete="off" maxlength="500" />
            </div>
          </form>
          <p id="geocode-status" class="status" role="status" aria-live="polite"></p>
          <p class="hint">Include as much detail as you can. Addresses are saved only on this device; search requests go to OpenStreetMap Nominatim.</p>
        </section>
        <section class="card" aria-labelledby="stops-heading">
          <div class="section-heading">
            <h2 id="stops-heading">2. Arrange stops</h2>
            <span id="stop-count" class="badge"></span>
          </div>
          <p class="hint">Stop 1 is the start. Optimization keeps it fixed and estimates the shortest order for the others.</p>
          <ol id="stops-list" class="stops-list"></ol>
          <div id="empty-stops" class="empty-state">
            <span aria-hidden="true">📍</span>
            <strong>No stops yet</strong>
            <p>Add your first address above.</p>
          </div>
          <label class="checkbox-row" for="round-trip">
            <input id="round-trip" type="checkbox" />
            <span>Return to the starting point</span>
          </label>
          <div class="button-grid">
            <button id="optimize-button" class="button secondary" type="button">Optimize &amp; build route</button>
            <button id="route-button" class="button primary" type="button">Build route</button>
          </div>
          <p id="route-status" class="status" role="status" aria-live="polite"></p>
        </section>
        <section id="route-summary" class="card summary" aria-label="Route summary" hidden>
          <div>
            <span>Driving distance</span>
            <strong id="route-distance"></strong>
          </div>
          <div>
            <span>Estimated time</span>
            <strong id="route-duration"></strong>
          </div>
        </section>
      </div>
      <div class="secondary-column">
        <section class="card next-card" aria-labelledby="next-heading">
          <p id="progress" class="eyebrow"></p>
          <h2 id="next-heading">Next stop</h2>
          <p id="next-address" class="next-address"></p>
          <p id="next-kids" class="next-kids" hidden></p>
          <p id="next-notes" class="next-notes" hidden></p>
          <div id="next-actions">
            <button id="start-navigation" class="button primary full-width" type="button">▶ Start navigation</button>
            <div class="button-grid">
              <a id="apple-nav" class="button secondary" target="_blank" rel="noopener">Apple Maps</a>
              <a id="google-nav" class="button secondary" target="_blank" rel="noopener">Google Maps</a>
            </div>
            <button id="mark-reached" class="button secondary full-width" type="button">Mark as reached</button>
          </div>
          <button id="reset-progress" class="text-button" type="button">Reset progress</button>
        </section>
        <section class="card map-card" aria-labelledby="map-heading">
          <h2 id="map-heading">Route map</h2>
          <div id="map" role="application" aria-label="Map of stops and driving route"></div>
          <p class="hint">Map tiles and road routing need internet. Recently viewed tiles may remain available offline.</p>
        </section>
      </div>
    </main>
    <footer>
      <span id="connection-status"></span>
      <span>Routing by OSRM · Maps by OpenStreetMap</span>
    </footer>
  </div>
`;

const ui = {
  addForm: element<HTMLFormElement>('#add-form'),
  addressInput: element<HTMLInputElement>('#address-input'),
  kidsCountInput: element<HTMLInputElement>('#kids-count-input'),
  kidsDetailsInput: element<HTMLInputElement>('#kids-details-input'),
  notesInput: element<HTMLInputElement>('#notes-input'),
  addButton: element<HTMLButtonElement>('#add-button'),
  geocodeStatus: element<HTMLParagraphElement>('#geocode-status'),
  stopCount: element<HTMLSpanElement>('#stop-count'),
  stopsList: element<HTMLOListElement>('#stops-list'),
  emptyStops: element<HTMLDivElement>('#empty-stops'),
  roundTrip: element<HTMLInputElement>('#round-trip'),
  optimizeButton: element<HTMLButtonElement>('#optimize-button'),
  routeButton: element<HTMLButtonElement>('#route-button'),
  routeStatus: element<HTMLParagraphElement>('#route-status'),
  routeSummary: element<HTMLElement>('#route-summary'),
  routeDistance: element<HTMLElement>('#route-distance'),
  routeDuration: element<HTMLElement>('#route-duration'),
  progress: element<HTMLParagraphElement>('#progress'),
  nextHeading: element<HTMLHeadingElement>('#next-heading'),
  nextAddress: element<HTMLParagraphElement>('#next-address'),
  nextKids: element<HTMLParagraphElement>('#next-kids'),
  nextNotes: element<HTMLParagraphElement>('#next-notes'),
  nextActions: element<HTMLDivElement>('#next-actions'),
  appleNav: element<HTMLAnchorElement>('#apple-nav'),
  googleNav: element<HTMLAnchorElement>('#google-nav'),
  startNavigation: element<HTMLButtonElement>('#start-navigation'),
  markReached: element<HTMLButtonElement>('#mark-reached'),
  resetProgress: element<HTMLButtonElement>('#reset-progress'),
  connectionStatus: element<HTMLSpanElement>('#connection-status')
};

const state = loadState(localStorage);
const geocoder = new NominatimGeocoder();
const routeMap = new RouteMap(element<HTMLDivElement>('#map'));
const navigationView = new NavigationView({
  getDestination: () => currentNavigationDestination(),
  onStopReached: () => {
    if (!routeComplete()) {
      state.activeStopIndex += 1;
      persist();
      render();
    }
  },
  onExit: () => render()
});
let editingStopId: string | null = null;
let busy = false;

function setStatus(target: HTMLElement, message: string, isError = false): void {
  target.textContent = message;
  target.classList.toggle('error', isError);
}

function persist(): void {
  try {
    saveState(state, localStorage);
  } catch {
    setStatus(ui.routeStatus, 'This browser could not save your latest change.', true);
  }
}

function invalidateRoute(): void {
  state.route = null;
  state.activeStopIndex = 0;
}

function currentRoute(): RouteResult | null {
  const route = state.route;
  if (!route || route.roundTrip !== state.roundTrip) {
    return null;
  }
  if (
    route.stopIds.length !== state.stops.length ||
    route.stopIds.some((id, index) => id !== state.stops[index]?.id)
  ) {
    return null;
  }
  return route;
}

function totalDestinations(): number {
  return state.stops.length + (state.roundTrip && state.stops.length > 0 ? 1 : 0);
}

function routeComplete(): boolean {
  return state.stops.length === 0 || state.activeStopIndex >= totalDestinations();
}

function currentNavigationDestination(): NavigationDestination | null {
  if (routeComplete()) {
    return null;
  }
  const returning = state.roundTrip && state.activeStopIndex === state.stops.length;
  const destinationIndex = state.activeStopIndex % state.stops.length;
  const stop = state.stops[destinationIndex];
  const label = returning
    ? `Return to start · ${stop.address}`
    : `${destinationIndex + 1}. ${stop.address}`;
  return { stop, label };
}

function renderStops(): void {
  const count = state.stops.length;
  ui.stopCount.textContent = `${count} ${count === 1 ? 'stop' : 'stops'}`;
  ui.emptyStops.hidden = count > 0;
  ui.stopsList.innerHTML = state.stops
    .map((stop, index) => {
      const id = escapeHtml(stop.id);
      const address = escapeHtml(stop.address);
      const kids = formatKids(stop);
      const kidsHtml = kids
        ? `<span class="stop-kids">🧒 ${escapeHtml(kids)}</span>`
        : '';
      const notes = stop.notes?.trim();
      const notesHtml = notes
        ? `<span class="stop-notes">🎁 ${escapeHtml(notes)}</span>`
        : '';
      if (editingStopId === stop.id) {
        const kidsCount = stop.kidsCount ?? '';
        const kidsDetails = escapeHtml(stop.kidsDetails ?? '');
        const notesValue = escapeHtml(stop.notes ?? '');
        return `
          <li class="stop-item editing">
            <span class="stop-number" aria-hidden="true">${index + 1}</span>
            <form class="edit-form" data-edit-form="${id}">
              <label class="sr-only" for="edit-address-${index}">Edit stop ${index + 1} address</label>
              <input id="edit-address-${index}" name="address" type="text" value="${address}" maxlength="500" required ${busy ? 'disabled' : ''} />
              <div class="kids-row">
                <div class="kids-count-field">
                  <label class="sr-only" for="edit-kids-count-${index}">Number of kids</label>
                  <input id="edit-kids-count-${index}" name="kidsCount" type="number" min="0" max="20" value="${kidsCount}" placeholder="Kids" ${busy ? 'disabled' : ''} />
                </div>
                <div class="kids-details-field">
                  <label class="sr-only" for="edit-kids-details-${index}">Kids names and ages</label>
                  <input id="edit-kids-details-${index}" name="kidsDetails" type="text" value="${kidsDetails}" placeholder="Names & ages" maxlength="200" ${busy ? 'disabled' : ''} />
                </div>
              </div>
              <div class="notes-field">
                <label class="sr-only" for="edit-notes-${index}">Notes</label>
                <input id="edit-notes-${index}" name="notes" type="text" value="${notesValue}" placeholder="Notes (e.g. where presents are hidden)" maxlength="500" ${busy ? 'disabled' : ''} />
              </div>
              <div class="edit-actions">
                <button class="button small primary" type="submit" ${busy ? 'disabled' : ''}>Save</button>
                <button class="button small secondary" type="button" data-action="cancel" data-id="${id}" ${busy ? 'disabled' : ''}>Cancel</button>
              </div>
            </form>
          </li>
        `;
      }

      return `
        <li class="stop-item">
          <span class="stop-number" aria-hidden="true">${index + 1}</span>
          <div class="stop-copy">
            <strong>${address}</strong>
            <span>${index === 0 ? 'Starting point' : `Stop ${index + 1}`}</span>
            ${kidsHtml}
            ${notesHtml}
          </div>
          <div class="stop-actions">
            <button class="icon-button" type="button" data-action="up" data-id="${id}" aria-label="Move stop ${index + 1} up" ${index === 0 || busy ? 'disabled' : ''}>↑</button>
            <button class="icon-button" type="button" data-action="down" data-id="${id}" aria-label="Move stop ${index + 1} down" ${index === count - 1 || busy ? 'disabled' : ''}>↓</button>
            <button class="button small secondary" type="button" data-action="edit" data-id="${id}" ${busy ? 'disabled' : ''}>Edit</button>
            <button class="button small danger" type="button" data-action="delete" data-id="${id}" ${busy ? 'disabled' : ''}>Delete</button>
          </div>
        </li>
      `;
    })
    .join('');
}

function renderNextStop(): void {
  const complete = routeComplete();
  const total = totalDestinations();
  ui.nextActions.hidden = complete;
  ui.markReached.disabled = busy || complete;
  ui.startNavigation.disabled = busy || complete;
  ui.resetProgress.disabled = busy || state.activeStopIndex === 0;

  if (state.stops.length === 0) {
    ui.progress.textContent = 'NO STOPS YET';
    ui.nextHeading.textContent = 'Next stop';
    ui.nextAddress.textContent = 'Add addresses to see your next destination.';
    ui.nextKids.hidden = true;
    ui.nextNotes.hidden = true;
    return;
  }

  if (complete) {
    ui.progress.textContent = `${total} OF ${total} DESTINATIONS REACHED`;
    ui.nextHeading.textContent = 'Route complete';
    ui.nextAddress.textContent = state.roundTrip
      ? 'Every stop is reached and Santa is back at the start.'
      : 'Every stop has been reached. Great driving!';
    ui.nextKids.hidden = true;
    ui.nextNotes.hidden = true;
    return;
  }

  const returning = state.roundTrip && state.activeStopIndex === state.stops.length;
  const destinationIndex = state.activeStopIndex % state.stops.length;
  const destination = state.stops[destinationIndex];
  const origin =
    state.activeStopIndex === 0
      ? null
      : state.stops[(state.activeStopIndex - 1) % state.stops.length];

  ui.progress.textContent = `DESTINATION ${state.activeStopIndex + 1} OF ${total}`;
  ui.nextHeading.textContent = returning ? 'Return to start' : 'Next stop';
  ui.nextAddress.textContent = returning
    ? state.stops[0].address
    : `${destinationIndex + 1}. ${destination.address}`;

  const kids = formatKids(destination);
  if (kids && !returning) {
    ui.nextKids.textContent = `🧒 ${kids}`;
    ui.nextKids.hidden = false;
  } else {
    ui.nextKids.hidden = true;
  }

  const notes = destination.notes?.trim();
  if (notes && !returning) {
    ui.nextNotes.textContent = `🎁 ${notes}`;
    ui.nextNotes.hidden = false;
  } else {
    ui.nextNotes.hidden = true;
  }

  ui.appleNav.href = directionsUrl(destination, origin, 'apple');
  ui.googleNav.href = directionsUrl(destination, origin, 'google');
}

function render(): void {
  const route = currentRoute();
  renderStops();
  renderNextStop();
  ui.roundTrip.checked = state.roundTrip;
  ui.roundTrip.disabled = busy;
  ui.addressInput.disabled = busy;
  ui.kidsCountInput.disabled = busy;
  ui.kidsDetailsInput.disabled = busy;
  ui.notesInput.disabled = busy;
  ui.addButton.disabled = busy;
  ui.optimizeButton.disabled = busy || state.stops.length < 3;
  ui.routeButton.disabled = busy || state.stops.length < 2;
  ui.routeSummary.hidden = !route;
  if (route) {
    ui.routeDistance.textContent = formatDistance(route.distanceMeters);
    ui.routeDuration.textContent = formatDuration(route.durationSeconds);
  }
  routeMap.update(state.stops, route);
}

async function addStop(): Promise<void> {
  const address = ui.addressInput.value.trim();
  if (!address || busy) {
    return;
  }

  const kidsCountRaw = ui.kidsCountInput.value.trim();
  const kidsCount = kidsCountRaw ? Number.parseInt(kidsCountRaw, 10) : undefined;
  const kidsDetails = ui.kidsDetailsInput.value.trim() || undefined;
  const notes = ui.notesInput.value.trim() || undefined;

  busy = true;
  render();
  setStatus(ui.geocodeStatus, 'Finding the address…');
  try {
    const result = await geocoder.geocode(address);
    state.stops.push({
      id: createId(),
      ...result,
      ...(kidsCount !== undefined && Number.isInteger(kidsCount) && kidsCount > 0
        ? { kidsCount }
        : {}),
      ...(kidsDetails ? { kidsDetails } : {}),
      ...(notes ? { notes } : {})
    });
    invalidateRoute();
    ui.addressInput.value = '';
    ui.kidsCountInput.value = '';
    ui.kidsDetailsInput.value = '';
    ui.notesInput.value = '';
    persist();
    setStatus(ui.geocodeStatus, 'Stop added.');
  } catch (error) {
    setStatus(ui.geocodeStatus, errorMessage(error), true);
  } finally {
    busy = false;
    render();
  }
}

async function saveEdit(id: string, address: string, kidsCount?: number, kidsDetails?: string, notes?: string): Promise<void> {
  const index = state.stops.findIndex((stop) => stop.id === id);
  if (index < 0 || !address.trim() || busy) {
    return;
  }

  busy = true;
  render();
  setStatus(ui.geocodeStatus, 'Updating the address…');
  try {
    const result = await geocoder.geocode(address);
    state.stops[index] = {
      ...state.stops[index],
      ...result,
      ...(kidsCount !== undefined && kidsCount > 0 ? { kidsCount } : { kidsCount: undefined }),
      ...(kidsDetails ? { kidsDetails } : { kidsDetails: undefined }),
      ...(notes ? { notes } : { notes: undefined })
    };
    editingStopId = null;
    invalidateRoute();
    persist();
    setStatus(ui.geocodeStatus, 'Stop updated.');
  } catch (error) {
    setStatus(ui.geocodeStatus, errorMessage(error), true);
  } finally {
    busy = false;
    render();
  }
}

async function calculateRoute(optimize: boolean): Promise<void> {
  if (busy || state.stops.length < 2) {
    return;
  }

  busy = true;
  render();
  setStatus(
    ui.routeStatus,
    optimize ? 'Optimizing stop order and building the road route…' : 'Building the road route…'
  );
  try {
    const orderedStops = optimize
      ? optimizeStopOrder(state.stops, state.roundTrip)
      : state.stops;
    const route = await buildRoute(orderedStops, state.roundTrip);
    state.stops = orderedStops;
    state.route = route;
    state.activeStopIndex = 0;
    persist();
    setStatus(
      ui.routeStatus,
      optimize ? 'Optimized route ready. Check it before setting off.' : 'Route ready.'
    );
  } catch (error) {
    state.route = null;
    setStatus(ui.routeStatus, errorMessage(error), true);
  } finally {
    busy = false;
    render();
  }
}

ui.addForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void addStop();
});

ui.stopsList.addEventListener('submit', (event) => {
  const form = event.target instanceof HTMLFormElement ? event.target : null;
  if (!form?.dataset.editForm) {
    return;
  }
  event.preventDefault();
  const data = new FormData(form);
  const address = data.get('address');
  const kidsCountRaw = data.get('kidsCount');
  const kidsDetailsRaw = data.get('kidsDetails');
  const kidsCount =
    typeof kidsCountRaw === 'string' && kidsCountRaw.trim()
      ? Number.parseInt(kidsCountRaw, 10)
      : undefined;
  const kidsDetails =
    typeof kidsDetailsRaw === 'string' && kidsDetailsRaw.trim()
      ? kidsDetailsRaw.trim()
      : undefined;
  const notesRaw = data.get('notes');
  const notes =
    typeof notesRaw === 'string' && notesRaw.trim()
      ? notesRaw.trim()
      : undefined;
  void saveEdit(
    form.dataset.editForm,
    typeof address === 'string' ? address : '',
    kidsCount !== undefined && Number.isInteger(kidsCount) ? kidsCount : undefined,
    kidsDetails,
    notes
  );
});

ui.stopsList.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const button = target?.closest<HTMLButtonElement>('button[data-action]');
  if (!button || busy) {
    return;
  }

  const id = button.dataset.id;
  const index = state.stops.findIndex((stop) => stop.id === id);
  if (index < 0) {
    return;
  }

  switch (button.dataset.action) {
    case 'up':
    case 'down': {
      const offset = button.dataset.action === 'up' ? -1 : 1;
      const destination = index + offset;
      if (destination >= 0 && destination < state.stops.length) {
        [state.stops[index], state.stops[destination]] = [
          state.stops[destination],
          state.stops[index]
        ];
        invalidateRoute();
        persist();
      }
      break;
    }
    case 'delete':
      state.stops.splice(index, 1);
      editingStopId = null;
      invalidateRoute();
      persist();
      break;
    case 'edit':
      editingStopId = id ?? null;
      break;
    case 'cancel':
      editingStopId = null;
      break;
  }
  render();
});

ui.roundTrip.addEventListener('change', () => {
  state.roundTrip = ui.roundTrip.checked;
  invalidateRoute();
  persist();
  render();
  setStatus(ui.routeStatus, 'Build the route again to apply the return trip.');
});

ui.optimizeButton.addEventListener('click', () => void calculateRoute(true));
ui.routeButton.addEventListener('click', () => void calculateRoute(false));

ui.startNavigation.addEventListener('click', () => {
  if (busy || routeComplete()) {
    return;
  }
  void navigationView.start();
});

ui.markReached.addEventListener('click', () => {
  if (!busy && !routeComplete()) {
    state.activeStopIndex += 1;
    persist();
    render();
  }
});

ui.resetProgress.addEventListener('click', () => {
  state.activeStopIndex = 0;
  persist();
  render();
});

function updateConnectionStatus(): void {
  ui.connectionStatus.textContent = navigator.onLine
    ? 'Online services available'
    : 'Offline · saved stops remain available';
}

window.addEventListener('online', updateConnectionStatus);
window.addEventListener('offline', updateConnectionStatus);
updateConnectionStatus();
render();
registerSW({ immediate: true });
