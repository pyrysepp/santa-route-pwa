import { beforeEach, describe, expect, it } from 'vitest';
import {
  detectLanguage,
  getLanguage,
  initLanguage,
  LANGUAGE_STORAGE_KEY,
  setLanguage,
  t
} from '../src/i18n';

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem'> & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value)
  };
}

describe('i18n', () => {
  beforeEach(() => {
    setLanguage('en');
  });

  it('defaults to English', () => {
    expect(getLanguage()).toBe('en');
    expect(t('addButton')).toBe('Add stop');
  });

  it('returns Finnish translations when Finnish is active', () => {
    setLanguage('fi');
    expect(getLanguage()).toBe('fi');
    expect(t('addButton')).toBe('Lisää pysähdys');
    expect(t('addressLabel')).toBe('Osoite');
    expect(t('routeButton')).toBe('Rakenna reitti');
  });

  it('persists language choice to storage', () => {
    const storage = memoryStorage();
    setLanguage('fi', storage);
    expect(storage.values.get(LANGUAGE_STORAGE_KEY)).toBe('fi');
  });

  it('detects stored language preference', () => {
    const storage = memoryStorage();
    storage.values.set(LANGUAGE_STORAGE_KEY, 'fi');
    expect(detectLanguage(storage)).toBe('fi');
  });

  it('falls back to English for unknown stored values', () => {
    const storage = memoryStorage();
    storage.values.set(LANGUAGE_STORAGE_KEY, 'de');
    expect(detectLanguage(storage)).toBe('en');
  });

  it('detects Finnish from browser language', () => {
    expect(detectLanguage(undefined, 'fi-FI')).toBe('fi');
    expect(detectLanguage(undefined, 'fi')).toBe('fi');
  });

  it('falls back to English for non-Finnish browser language', () => {
    expect(detectLanguage(undefined, 'en-US')).toBe('en');
    expect(detectLanguage(undefined, 'sv-SE')).toBe('en');
    expect(detectLanguage(undefined, undefined)).toBe('en');
  });

  it('prefers stored language over browser language', () => {
    const storage = memoryStorage();
    storage.values.set(LANGUAGE_STORAGE_KEY, 'en');
    expect(detectLanguage(storage, 'fi-FI')).toBe('en');
  });

  it('initializes language from storage', () => {
    const storage = memoryStorage();
    storage.values.set(LANGUAGE_STORAGE_KEY, 'fi');
    const lang = initLanguage(storage);
    expect(lang).toBe('fi');
    expect(getLanguage()).toBe('fi');
  });

  it('formats parameterized translations', () => {
    expect(t('stopCount', 1 as never)).toBe('1 stop');
    expect(t('stopCount', 5 as never)).toBe('5 stops');
    setLanguage('fi');
    expect(t('stopCount', 1 as never)).toBe('1 pysähdys');
    expect(t('stopCount', 5 as never)).toBe('5 pysähdystä');
  });

  it('formats stop label with number', () => {
    expect(t('stopLabel', 3 as never)).toBe('Stop 3');
    setLanguage('fi');
    expect(t('stopLabel', 3 as never)).toBe('Pysähdys 3');
  });

  it('formats destination progress', () => {
    expect(t('destinationProgress', 2 as never, 5 as never)).toBe('DESTINATION 2 OF 5');
    setLanguage('fi');
    expect(t('destinationProgress', 2 as never, 5 as never)).toBe('MÄÄRÄNPÄÄ 2 / 5');
  });

  it('formats move up/down labels', () => {
    expect(t('moveUp', 2 as never)).toBe('Move stop 2 up');
    expect(t('moveDown', 2 as never)).toBe('Move stop 2 down');
    setLanguage('fi');
    expect(t('moveUp', 2 as never)).toBe('Siirrä pysähdystä 2 ylös');
    expect(t('moveDown', 2 as never)).toBe('Siirrä pysähdystä 2 alas');
  });

  it('provides Finnish error messages', () => {
    setLanguage('fi');
    expect(t('enterAddressFirst')).toBe('Anna ensin osoite.');
    expect(t('addTwoStops')).toBe('Lisää vähintään kaksi pysähdystä rakentaaksesi reitin.');
    expect(t('somethingWentWrong')).toBe('Jokin meni pieleen. Yritä uudelleen.');
  });

  it('provides Finnish duration units', () => {
    setLanguage('fi');
    expect(t('hoursShort')).toBe('t');
    expect(t('minutesShort')).toBe('min');
  });

  it('provides Finnish status messages', () => {
    setLanguage('fi');
    expect(t('findingAddress')).toBe('Etsitään osoitetta…');
    expect(t('stopAdded')).toBe('Pysähdys lisätty.');
    expect(t('routeReady')).toBe('Reitti valmis.');
    expect(t('onlineStatus')).toBe('Verkkopalvelut käytettävissä');
    expect(t('offlineStatus')).toBe('Offline · tallennetut pysähdykset saatavilla');
  });
});
