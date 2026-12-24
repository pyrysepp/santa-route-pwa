import 'leaflet/dist/leaflet.css';
import './style.css';
import { registerSW } from 'virtual:pwa-register';
import { NominatimGeocoder } from './geocoding';
import { getLanguage, initLanguage, languages, setLanguage, t } from './i18n';
import type { Language } from './i18n';
import { RouteMap } from './map';
import { directionsUrl } from './navigation';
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
  return error instanceof Error ? error.message : t('somethingWentWrong');
}

function createId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatDistance(meters: number): string {
  return `${(meters / 1000).toFixed(1)} km · ${(meters / 1609.344).toFixed(1)} mi`;
}

function formatDuration(seconds: number): string {
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0
    ? `${hours} ${t('hoursShort')} ${minutes} ${t('minutesShort')}`
    : `${minutes} ${t('minutesShort')}`;
}

function formatKids(stop: { kidsCount?: number; kidsDetails?: string }): string {
  const parts: string[] = [];
  if (stop.kidsCount !== undefined && stop.kidsCount > 0) {
    parts.push(`${stop.kidsCount} ${stop.kidsCount === 1 ? t('kid') : t('kids')}`);
  }
  if (stop.kidsDetails?.trim()) {
    parts.push(stop.kidsDetails.trim());
  }
  return parts.join(' · ');
}

initLanguage(localStorage, navigator.language);

const app = element<HTMLDivElement>('#app');
app.innerHTML = `
  <div class="app-shell">
    <header class="hero">
      <div class="hero-content">
        <div class="hero-top">
          <p class="eyebrow" data-i18n="heroEyebrow"></p>
          <div class="language-switcher">
            <label class="sr-only" for="language-select" data-i18n="languageLabel"></label>
            <select id="language-select"></select>
          </div>
        </div>
        <h1><span aria-hidden="true">🎅</span> <span data-i18n="heroTitle"></span></h1>
        <p data-i18n="heroDescription"></p>
      </div>
    </header>
    <main class="layout">
      <div class="primary-column">
        <section class="card" aria-labelledby="add-heading">
          <h2 id="add-heading" data-i18n="addHeading"></h2>
          <form id="add-form">
            <label for="address-input" data-i18n="addressLabel"></label>
            <div class="input-row">
              <input id="address-input" name="address" type="text" autocomplete="off" maxlength="500" required />
              <button id="add-button" class="button primary" type="submit" data-i18n="addButton"></button>
            </div>
            <div class="kids-row">
              <div class="kids-count-field">
                <label for="kids-count-input"><span data-i18n="kidsLabel"></span> <span class="optional" data-i18n="optional"></span></label>
                <input id="kids-count-input" name="kidsCount" type="number" min="0" max="20" />
              </div>
              <div class="kids-details-field">
                <label for="kids-details-input"><span data-i18n="kidsDetailsLabel"></span> <span class="optional" data-i18n="optional"></span></label>
                <input id="kids-details-input" name="kidsDetails" type="text" autocomplete="off" maxlength="200" />
              </div>
            </div>
            <div class="notes-field">
              <label for="notes-input"><span data-i18n="notesLabel"></span> <span class="optional" data-i18n="optional"></span></label>
              <input id="notes-input" name="notes" type="text" autocomplete="off" maxlength="500" />
            </div>
          </form>
          <p id="geocode-status" class="status" role="status" aria-live="polite"></p>
          <p class="hint" data-i18n="geocodeHint"></p>
        </section>
        <section class="card" aria-labelledby="stops-heading">
          <div class="section-heading">
            <h2 id="stops-heading" data-i18n="stopsHeading"></h2>
            <span id="stop-count" class="badge"></span>
          </div>
          <p class="hint" data-i18n="stopsHint"></p>
          <ol id="stops-list" class="stops-list"></ol>
          <div id="empty-stops" class="empty-state">
            <span aria-hidden="true">📍</span>
            <strong data-i18n="emptyStopsTitle"></strong>
            <p data-i18n="emptyStopsDescription"></p>
          </div>
          <label class="checkbox-row" for="round-trip">
            <input id="round-trip" type="checkbox" />
            <span data-i18n="roundTripLabel"></span>
          </label>
          <div class="button-grid">
            <button id="optimize-button" class="button secondary" type="button" data-i18n="optimizeButton"></button>
            <button id="route-button" class="button primary" type="button" data-i18n="routeButton"></button>
          </div>
          <p id="route-status" class="status" role="status" aria-live="polite"></p>
        </section>
        <section id="route-summary" class="card summary" aria-label="Route summary" hidden>
          <div>
            <span data-i18n="drivingDistance"></span>
            <strong id="route-distance"></strong>
          </div>
          <div>
            <span data-i18n="estimatedTime"></span>
            <strong id="route-duration"></strong>
          </div>
        </section>
      </div>
      <div class="secondary-column">
        <section class="card next-card" aria-labelledby="next-heading">
          <p id="progress" class="eyebrow"></p>
          <h2 id="next-heading" data-i18n="nextStopHeading"></h2>
          <p id="next-address" class="next-address"></p>
          <p id="next-kids" class="next-kids" hidden></p>
          <p id="next-notes" class="next-notes" hidden></p>
          <div id="next-actions">
            <div class="button-grid">
              <a id="apple-nav" class="button secondary" target="_blank" rel="noopener" data-i18n="appleMaps"></a>
              <a id="google-nav" class="button secondary" target="_blank" rel="noopener" data-i18n="googleMaps"></a>
            </div>
            <button id="mark-reached" class="button primary full-width" type="button" data-i18n="markReached"></button>
          </div>
          <button id="reset-progress" class="text-button" type="button" data-i18n="resetProgress"></button>
        </section>
        <section class="card map-card" aria-labelledby="map-heading">
          <h2 id="map-heading" data-i18n="mapHeading"></h2>
          <div id="map" role="application"></div>
          <p class="hint" data-i18n="mapHint"></p>
        </section>
      </div>
    </main>
    <footer>
      <span id="connection-status"></span>
      <span data-i18n="routingCredit"></span>
    </footer>
  </div>
`;

const ui = {
  languageSelect: element<HTMLSelectElement>('#language-select'),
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
  markReached: element<HTMLButtonElement>('#mark-reached'),
  resetProgress: element<HTMLButtonElement>('#reset-progress'),
  connectionStatus: element<HTMLSpanElement>('#connection-status'),
  map: element<HTMLDivElement>('#map')
};

const state = loadState(localStorage);
const geocoder = new NominatimGeocoder();
const routeMap = new RouteMap(ui.map);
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
    setStatus(ui.routeStatus, t('saveFailed'), true);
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

function populateLanguageSelect(): void {
  ui.languageSelect.innerHTML = (Object.entries(languages) as Array<[Language, string]>)
    .map(([code, label]) => `<option value="${code}">${escapeHtml(label)}</option>`)
    .join('');
}

function applyStaticTranslations(): void {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as Parameters<typeof t>[0];
    el.textContent = t(key);
  });

  ui.addressInput.placeholder = t('addressPlaceholder');
  ui.kidsCountInput.placeholder = t('kidsCountPlaceholder');
  ui.kidsDetailsInput.placeholder = t('kidsDetailsPlaceholder');
  ui.notesInput.placeholder = t('notesPlaceholder');
  ui.map.setAttribute('aria-label', t('mapAriaLabel'));
  ui.routeSummary.setAttribute('aria-label', t('routeSummaryLabel'));
  ui.languageSelect.setAttribute('aria-label', t('languageLabel'));
  ui.languageSelect.value = getLanguage();
}

function renderStops(): void {
  const count = state.stops.length;
  ui.stopCount.textContent = t('stopCount', count as never);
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
              <label class="sr-only" for="edit-address-${index}">${t('editStopAddress', (index + 1) as never)}</label>
              <input id="edit-address-${index}" name="address" type="text" value="${address}" maxlength="500" required ${busy ? 'disabled' : ''} />
              <div class="kids-row">
                <div class="kids-count-field">
                  <label class="sr-only" for="edit-kids-count-${index}">${t('numberOfKids')}</label>
                  <input id="edit-kids-count-${index}" name="kidsCount" type="number" min="0" max="20" value="${kidsCount}" placeholder="${t('kidsPlaceholder')}" ${busy ? 'disabled' : ''} />
                </div>
                <div class="kids-details-field">
                  <label class="sr-only" for="edit-kids-details-${index}">${t('kidsNamesAndAges')}</label>
                  <input id="edit-kids-details-${index}" name="kidsDetails" type="text" value="${kidsDetails}" placeholder="${t('namesAndAgesPlaceholder')}" maxlength="200" ${busy ? 'disabled' : ''} />
                </div>
              </div>
              <div class="notes-field">
                <label class="sr-only" for="edit-notes-${index}">${t('editNotes')}</label>
                <input id="edit-notes-${index}" name="notes" type="text" value="${notesValue}" placeholder="${t('editNotesPlaceholder')}" maxlength="500" ${busy ? 'disabled' : ''} />
              </div>
              <div class="edit-actions">
                <button class="button small primary" type="submit" ${busy ? 'disabled' : ''}>${t('save')}</button>
                <button class="button small secondary" type="button" data-action="cancel" data-id="${id}" ${busy ? 'disabled' : ''}>${t('cancel')}</button>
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
            <span>${index === 0 ? t('startingPoint') : t('stopLabel', (index + 1) as never)}</span>
            ${kidsHtml}
            ${notesHtml}
          </div>
          <div class="stop-actions">
            <button class="icon-button" type="button" data-action="up" data-id="${id}" aria-label="${t('moveUp', (index + 1) as never)}" ${index === 0 || busy ? 'disabled' : ''}>↑</button>
            <button class="icon-button" type="button" data-action="down" data-id="${id}" aria-label="${t('moveDown', (index + 1) as never)}" ${index === count - 1 || busy ? 'disabled' : ''}>↓</button>
            <button class="button small secondary" type="button" data-action="edit" data-id="${id}" ${busy ? 'disabled' : ''}>${t('edit')}</button>
            <button class="button small danger" type="button" data-action="delete" data-id="${id}" ${busy ? 'disabled' : ''}>${t('delete')}</button>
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
  ui.resetProgress.disabled = busy || state.activeStopIndex === 0;

  if (state.stops.length === 0) {
    ui.progress.textContent = t('noStopsYet');
    ui.nextHeading.textContent = t('nextStopHeading');
    ui.nextAddress.textContent = t('noStopsMessage');
    ui.nextKids.hidden = true;
    ui.nextNotes.hidden = true;
    return;
  }

  if (complete) {
    ui.progress.textContent = t('destinationsReached', total as never);
    ui.nextHeading.textContent = t('routeComplete');
    ui.nextAddress.textContent = state.roundTrip
      ? t('routeCompleteRoundTrip')
      : t('routeCompleteOneWay');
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

  ui.progress.textContent = t('destinationProgress', (state.activeStopIndex + 1) as never, total as never);
  ui.nextHeading.textContent = returning ? t('returnToStart') : t('nextStopHeading');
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

function handleLanguageChange(lang: Language): void {
  setLanguage(lang, localStorage);
  applyStaticTranslations();
  render();
  updateConnectionStatus();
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
  setStatus(ui.geocodeStatus, t('findingAddress'));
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
    setStatus(ui.geocodeStatus, t('stopAdded'));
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
  setStatus(ui.geocodeStatus, t('updatingAddress'));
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
    setStatus(ui.geocodeStatus, t('stopUpdated'));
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
    optimize ? t('optimizingRoute') : t('buildingRoute')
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
      optimize ? t('optimizedRouteReady') : t('routeReady')
    );
  } catch (error) {
    state.route = null;
    setStatus(ui.routeStatus, errorMessage(error), true);
  } finally {
    busy = false;
    render();
  }
}

ui.languageSelect.addEventListener('change', () => {
  handleLanguageChange(ui.languageSelect.value as Language);
});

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
  setStatus(ui.routeStatus, t('rebuildRoute'));
});

ui.optimizeButton.addEventListener('click', () => void calculateRoute(true));
ui.routeButton.addEventListener('click', () => void calculateRoute(false));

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
    ? t('onlineStatus')
    : t('offlineStatus');
}

window.addEventListener('online', updateConnectionStatus);
window.addEventListener('offline', updateConnectionStatus);

populateLanguageSelect();
applyStaticTranslations();
updateConnectionStatus();
render();
registerSW({ immediate: true });
