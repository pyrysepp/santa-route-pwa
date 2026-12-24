export type Language = 'en' | 'fi';

export const LANGUAGE_STORAGE_KEY = 'santa-route-pwa-lang';

export const languages: Record<Language, string> = {
  en: 'English',
  fi: 'Suomi'
};

type TranslationValue = string | ((...args: never[]) => string);

const en = {
  skipLink: 'Skip to content',
  languageLabel: 'Language',
  heroEyebrow: 'Christmas Eve co-pilot',
  heroTitle: 'Santa Route',
  heroDescription: 'Add the addresses, put the stops in order, and keep every delivery moving.',
  addHeading: '1. Add addresses',
  addressLabel: 'Address',
  addressPlaceholder: 'Street, town, postal code',
  addButton: 'Add stop',
  kidsLabel: 'Kids',
  optional: '(optional)',
  kidsCountPlaceholder: '0',
  kidsDetailsLabel: 'Names & ages',
  kidsDetailsPlaceholder: 'e.g. Emma (7), Liam (4)',
  notesLabel: 'Notes',
  notesPlaceholder: 'e.g. Presents hidden in the hallway closet',
  geocodeHint: 'Include as much detail as you can. Addresses are saved only on this device; search requests go to OpenStreetMap Nominatim.',
  stopsHeading: '2. Arrange stops',
  stopsHint: 'Stop 1 is the start. Optimization keeps it fixed and estimates the shortest order for the others.',
  emptyStopsTitle: 'No stops yet',
  emptyStopsDescription: 'Add your first address above.',
  roundTripLabel: 'Return to the starting point',
  optimizeButton: 'Optimize & build route',
  routeButton: 'Build route',
  routeSummaryLabel: 'Route summary',
  drivingDistance: 'Driving distance',
  estimatedTime: 'Estimated time',
  nextStopHeading: 'Next stop',
  appleMaps: 'Apple Maps',
  googleMaps: 'Google Maps',
  markReached: 'Mark as reached',
  resetProgress: 'Reset progress',
  mapHeading: 'Route map',
  mapAriaLabel: 'Map of stops and driving route',
  mapHint: 'Map tiles and road routing need internet. Recently viewed tiles may remain available offline.',
  routingCredit: 'Routing by OSRM · Maps by OpenStreetMap',
  onlineStatus: 'Online services available',
  offlineStatus: 'Offline · saved stops remain available',
  noStopsYet: 'NO STOPS YET',
  noStopsMessage: 'Add addresses to see your next destination.',
  routeComplete: 'Route complete',
  routeCompleteRoundTrip: 'Every stop is reached and Santa is back at the start.',
  routeCompleteOneWay: 'Every stop has been reached. Great driving!',
  returnToStart: 'Return to start',
  startingPoint: 'Starting point',
  stopLabel: (n: number) => `Stop ${n}`,
  stopCount: (n: number) => `${n} ${n === 1 ? 'stop' : 'stops'}`,
  destinationProgress: (current: number, total: number) => `DESTINATION ${current} OF ${total}`,
  destinationsReached: (total: number) => `${total} OF ${total} DESTINATIONS REACHED`,
  editStopAddress: (n: number) => `Edit stop ${n} address`,
  numberOfKids: 'Number of kids',
  kidsPlaceholder: 'Kids',
  kidsNamesAndAges: 'Kids names and ages',
  namesAndAgesPlaceholder: 'Names & ages',
  editNotes: 'Notes',
  editNotesPlaceholder: 'Notes (e.g. where presents are hidden)',
  save: 'Save',
  cancel: 'Cancel',
  edit: 'Edit',
  delete: 'Delete',
  moveUp: (n: number) => `Move stop ${n} up`,
  moveDown: (n: number) => `Move stop ${n} down`,
  kid: 'kid',
  kids: 'kids',
  findingAddress: 'Finding the address…',
  stopAdded: 'Stop added.',
  updatingAddress: 'Updating the address…',
  stopUpdated: 'Stop updated.',
  optimizingRoute: 'Optimizing stop order and building the road route…',
  buildingRoute: 'Building the road route…',
  optimizedRouteReady: 'Optimized route ready. Check it before setting off.',
  routeReady: 'Route ready.',
  saveFailed: 'This browser could not save your latest change.',
  rebuildRoute: 'Build the route again to apply the return trip.',
  somethingWentWrong: 'Something went wrong. Please try again.',
  enterAddressFirst: 'Enter an address first.',
  addressSearchUnavailable: 'Address search is unavailable. Check your connection and try again.',
  noMatchingAddress: 'No matching address was found. Try adding a town or postal code.',
  invalidAddressResult: 'The address service returned an invalid result. Please try again.',
  routingUnavailable: 'Road routing is unavailable. Check your connection and try again.',
  routeNotFound: 'A driving route could not be found between these stops.',
  invalidRoute: 'The routing service returned an invalid route.',
  addTwoStops: 'Add at least two stops to build a route.',
  invalidCoordinates: 'One of the stops has invalid coordinates.',
  hoursShort: 'hr',
  minutesShort: 'min'
} as const;

export type TranslationKey = keyof typeof en;

const fi: Record<TranslationKey, TranslationValue> = {
  skipLink: 'Siirry sisältöön',
  languageLabel: 'Kieli',
  heroEyebrow: 'Jouluaaton apuri',
  heroTitle: 'Santa Route',
  heroDescription: 'Lisää osoitteet, järjestele pysähdykset ja pidä jokainen toimitus liikkeessä.',
  addHeading: '1. Lisää osoitteet',
  addressLabel: 'Osoite',
  addressPlaceholder: 'Katu, kaupunki, postinumero',
  addButton: 'Lisää pysähdys',
  kidsLabel: 'Lapset',
  optional: '(valinnainen)',
  kidsCountPlaceholder: '0',
  kidsDetailsLabel: 'Nimet ja iät',
  kidsDetailsPlaceholder: 'esim. Emma (7), Liam (4)',
  notesLabel: 'Muistiinpanot',
  notesPlaceholder: 'esim. Lahjat piilotettu eteisen kaappiin',
  geocodeHint: 'Anna mahdollisimman tarkat tiedot. Osoitteet tallennetaan vain tälle laitteelle; hakupyynnöt menevät OpenStreetMap Nominatim -palveluun.',
  stopsHeading: '2. Järjestele pysähdykset',
  stopsHint: 'Pysähdys 1 on lähtöpiste. Optimointi pitää sen paikallaan ja arvioi lyhimmän järjestyksen muille.',
  emptyStopsTitle: 'Ei vielä pysähdyksiä',
  emptyStopsDescription: 'Lisää ensimmäinen osoitteesi yllä.',
  roundTripLabel: 'Palaa lähtöpisteeseen',
  optimizeButton: 'Optimoi ja rakenna reitti',
  routeButton: 'Rakenna reitti',
  routeSummaryLabel: 'Reitin yhteenveto',
  drivingDistance: 'Ajomatka',
  estimatedTime: 'Arvioitu aika',
  nextStopHeading: 'Seuraava pysähdys',
  appleMaps: 'Apple Maps',
  googleMaps: 'Google Maps',
  markReached: 'Merkitse saavutetuksi',
  resetProgress: 'Nollaa edistyminen',
  mapHeading: 'Reittikartta',
  mapAriaLabel: 'Kartta pysähdyksistä ja ajoreitistä',
  mapHint: 'Karttatiilet ja reititys vaativat internet-yhteyden. Äskettäin katsellut tiilet voivat olla saatavilla offline-tilassa.',
  routingCredit: 'Reititys: OSRM · Kartat: OpenStreetMap',
  onlineStatus: 'Verkkopalvelut käytettävissä',
  offlineStatus: 'Offline · tallennetut pysähdykset saatavilla',
  noStopsYet: 'EI VIELÄ PYSÄHDYKSIÄ',
  noStopsMessage: 'Lisää osoitteita nähdäksesi seuraavan määränpään.',
  routeComplete: 'Reitti valmis',
  routeCompleteRoundTrip: 'Jokainen pysähdys on saavutettu ja Joulupukki on takaisin lähtöpisteessä.',
  routeCompleteOneWay: 'Jokainen pysähdys on saavutettu. Hienoa ajamista!',
  returnToStart: 'Palaa lähtöpisteeseen',
  startingPoint: 'Lähtöpiste',
  stopLabel: (n: number) => `Pysähdys ${n}`,
  stopCount: (n: number) => `${n} ${n === 1 ? 'pysähdys' : 'pysähdystä'}`,
  destinationProgress: (current: number, total: number) => `MÄÄRÄNPÄÄ ${current} / ${total}`,
  destinationsReached: (total: number) => `${total} / ${total} MÄÄRÄNPÄÄTA SAAVUTETTU`,
  editStopAddress: (n: number) => `Muokkaa pysähdyksen ${n} osoitetta`,
  numberOfKids: 'Lasten lukumäärä',
  kidsPlaceholder: 'Lapset',
  kidsNamesAndAges: 'Lasten nimet ja iät',
  namesAndAgesPlaceholder: 'Nimet ja iät',
  editNotes: 'Muistiinpanot',
  editNotesPlaceholder: 'Muistiinpanot (esim. mihin lahjat on piilotettu)',
  save: 'Tallenna',
  cancel: 'Peruuta',
  edit: 'Muokkaa',
  delete: 'Poista',
  moveUp: (n: number) => `Siirrä pysähdystä ${n} ylös`,
  moveDown: (n: number) => `Siirrä pysähdystä ${n} alas`,
  kid: 'lasta',
  kids: 'lasta',
  findingAddress: 'Etsitään osoitetta…',
  stopAdded: 'Pysähdys lisätty.',
  updatingAddress: 'Päivitetään osoitetta…',
  stopUpdated: 'Pysähdys päivitetty.',
  optimizingRoute: 'Optimoidaan pysähdysjärjestystä ja rakennetaan ajoreittiä…',
  buildingRoute: 'Rakennetaan ajoreittiä…',
  optimizedRouteReady: 'Optimoitu reitti valmis. Tarkista se ennen lähtöä.',
  routeReady: 'Reitti valmis.',
  saveFailed: 'Tämä selain ei voinut tallentaa viimeisintä muutosta.',
  rebuildRoute: 'Rakenna reitti uudelleen ottaaksesi paluumatkan käyttöön.',
  somethingWentWrong: 'Jokin meni pieleen. Yritä uudelleen.',
  enterAddressFirst: 'Anna ensin osoite.',
  addressSearchUnavailable: 'Osoitehaku ei ole käytettävissä. Tarkista yhteys ja yritä uudelleen.',
  noMatchingAddress: 'Vastaavaa osoitetta ei löytynyt. Kokeile lisätä kaupunki tai postinumero.',
  invalidAddressResult: 'Osoitepalvelu palautti virheellisen tuloksen. Yritä uudelleen.',
  routingUnavailable: 'Reititys ei ole käytettävissä. Tarkista yhteys ja yritä uudelleen.',
  routeNotFound: 'Ajoreittiä ei löytynyt näiden pysähdysten välille.',
  invalidRoute: 'Reitityspalvelu palautti virheellisen reitin.',
  addTwoStops: 'Lisää vähintään kaksi pysähdystä rakentaaksesi reitin.',
  invalidCoordinates: 'Yhdellä pysähdyksellä on virheelliset koordinaatit.',
  hoursShort: 't',
  minutesShort: 'min'
};

const translations: Record<Language, Record<TranslationKey, TranslationValue>> = { en, fi };

let currentLanguage: Language = 'en';

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

export function detectLanguage(
  storage?: ReadableStorage,
  browserLanguage?: string
): Language {
  if (storage) {
    try {
      const stored = storage.getItem(LANGUAGE_STORAGE_KEY);
      if (stored === 'en' || stored === 'fi') {
        return stored;
      }
    } catch {
      // storage unavailable
    }
  }
  const lang = (browserLanguage ?? '').slice(0, 2).toLowerCase();
  if (lang === 'fi') {
    return 'fi';
  }
  return 'en';
}

export function setLanguage(lang: Language, storage?: WritableStorage): void {
  currentLanguage = lang;
  if (storage) {
    try {
      storage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // storage unavailable
    }
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

export function getLanguage(): Language {
  return currentLanguage;
}

export function initLanguage(storage?: ReadableStorage, browserLanguage?: string): Language {
  const lang = detectLanguage(storage, browserLanguage);
  currentLanguage = lang;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
  return lang;
}

export function t(key: TranslationKey, ...args: never[]): string {
  const value = translations[currentLanguage][key] ?? translations.en[key];
  if (typeof value === 'function') {
    return (value as (...a: unknown[]) => string)(...args);
  }
  return value;
}
