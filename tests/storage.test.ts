import { describe, expect, it } from 'vitest';
import { loadState, saveState, STORAGE_KEY } from '../src/storage';
import type { PersistedState } from '../src/types';

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem'> & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value)
  };
}

const state: PersistedState = {
  version: 1,
  stops: [
    {
      id: 'a',
      address: 'Address A',
      lat: 40,
      lon: -3,
      kidsCount: 2,
      kidsDetails: 'Emma (7), Liam (4)',
      notes: 'Presents hidden in the hallway closet',
      paymentMethod: 'mobilepay',
      paymentNote: 'Paid via MobilePay number 12345678',
      paymentDone: true
    },
    { id: 'b', address: 'Address B', lat: 41, lon: -4 }
  ],
  activeStopIndex: 0,
  roundTrip: false,
  route: null
};

describe('storage', () => {
  it('round-trips saved state', () => {
    const storage = memoryStorage();
    saveState(state, storage);
    expect(storage.values.has(STORAGE_KEY)).toBe(true);
    expect(loadState(storage)).toEqual(state);
  });

  it('round-trips stops with kids info', () => {
    const storage = memoryStorage();
    saveState(state, storage);
    const loaded = loadState(storage);
    expect(loaded.stops[0].kidsCount).toBe(2);
    expect(loaded.stops[0].kidsDetails).toBe('Emma (7), Liam (4)');
    expect(loaded.stops[1].kidsCount).toBeUndefined();
    expect(loaded.stops[1].kidsDetails).toBeUndefined();
  });

  it('round-trips stops with notes', () => {
    const storage = memoryStorage();
    saveState(state, storage);
    const loaded = loadState(storage);
    expect(loaded.stops[0].notes).toBe('Presents hidden in the hallway closet');
    expect(loaded.stops[1].notes).toBeUndefined();
  });

  it('round-trips stops with payment info', () => {
    const storage = memoryStorage();
    saveState(state, storage);
    const loaded = loadState(storage);
    expect(loaded.stops[0].paymentMethod).toBe('mobilepay');
    expect(loaded.stops[0].paymentNote).toBe('Paid via MobilePay number 12345678');
    expect(loaded.stops[0].paymentDone).toBe(true);
    expect(loaded.stops[1].paymentMethod).toBeUndefined();
    expect(loaded.stops[1].paymentNote).toBeUndefined();
    expect(loaded.stops[1].paymentDone).toBeUndefined();
  });

  it('round-trips stops with payment not done', () => {
    const storage = memoryStorage();
    saveState(
      {
        ...state,
        stops: [{ id: 'a', address: 'Address A', lat: 40, lon: -3, paymentDone: false }]
      },
      storage
    );
    expect(loadState(storage).stops[0].paymentDone).toBe(false);
  });

  it('rejects stops with non-boolean paymentDone', () => {
    const storage = memoryStorage();
    storage.values.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        stops: [{ id: 'a', address: 'A', lat: 40, lon: -3, paymentDone: 'yes' }],
        activeStopIndex: 0,
        roundTrip: false,
        route: null
      })
    );
    expect(loadState(storage).stops).toEqual([]);
  });

  it('rejects stops with invalid paymentMethod', () => {
    const storage = memoryStorage();
    storage.values.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        stops: [{ id: 'a', address: 'A', lat: 40, lon: -3, paymentMethod: 'card' }],
        activeStopIndex: 0,
        roundTrip: false,
        route: null
      })
    );
    expect(loadState(storage).stops).toEqual([]);
  });

  it('rejects stops with non-string paymentNote', () => {
    const storage = memoryStorage();
    storage.values.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        stops: [{ id: 'a', address: 'A', lat: 40, lon: -3, paymentNote: 42 }],
        activeStopIndex: 0,
        roundTrip: false,
        route: null
      })
    );
    expect(loadState(storage).stops).toEqual([]);
  });

  it('rejects stops with non-string notes', () => {
    const storage = memoryStorage();
    storage.values.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        stops: [{ id: 'a', address: 'A', lat: 40, lon: -3, notes: 42 }],
        activeStopIndex: 0,
        roundTrip: false,
        route: null
      })
    );
    expect(loadState(storage).stops).toEqual([]);
  });

  it('rejects stops with invalid kidsCount', () => {
    const storage = memoryStorage();
    storage.values.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        stops: [{ id: 'a', address: 'A', lat: 40, lon: -3, kidsCount: -1 }],
        activeStopIndex: 0,
        roundTrip: false,
        route: null
      })
    );
    expect(loadState(storage).stops).toEqual([]);
  });

  it('rejects stops with non-integer kidsCount', () => {
    const storage = memoryStorage();
    storage.values.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        stops: [{ id: 'a', address: 'A', lat: 40, lon: -3, kidsCount: 2.5 }],
        activeStopIndex: 0,
        roundTrip: false,
        route: null
      })
    );
    expect(loadState(storage).stops).toEqual([]);
  });

  it('returns an empty state for invalid JSON', () => {
    const storage = memoryStorage();
    storage.values.set(STORAGE_KEY, '{not-json');
    expect(loadState(storage)).toEqual({
      version: 1,
      stops: [],
      activeStopIndex: 0,
      roundTrip: false,
      route: null
    });
  });
});
