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
  stops: [{ id: 'a', address: 'Address A', lat: 40, lon: -3 }],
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
