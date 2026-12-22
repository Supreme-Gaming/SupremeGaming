import { readStoredJson, removeStoredItem, writeStoredJson, type KeyValueStore } from './local-storage';

class MemoryStore implements KeyValueStore {
  private readonly values = new Map<string, string>();

  public getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  public setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  public removeItem(key: string): void {
    this.values.delete(key);
  }
}

describe('local storage utilities', () => {
  let store: MemoryStore;

  beforeEach(() => {
    store = new MemoryStore();
  });

  it('returns undefined when the key is missing', () => {
    expect(readStoredJson(store, 'drafts')).toBeUndefined();
  });

  it('writes and reads JSON values', () => {
    writeStoredJson(store, 'drafts', [{ mapName: 'A1' }]);

    expect(readStoredJson(store, 'drafts')).toEqual([{ mapName: 'A1' }]);
  });

  it('throws when stored JSON is invalid', () => {
    store.setItem('drafts', '{');

    expect(() => readStoredJson(store, 'drafts')).toThrow('Stored value for drafts is not valid JSON');
  });

  it('removes a stored key', () => {
    writeStoredJson(store, 'drafts', [{ mapName: 'A1' }]);
    removeStoredItem(store, 'drafts');

    expect(readStoredJson(store, 'drafts')).toBeUndefined();
  });
});
