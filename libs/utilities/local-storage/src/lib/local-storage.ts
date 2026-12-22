/** Minimal Storage surface used by the JSON helpers. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Read and parse a stored JSON value. Missing keys return undefined. */
export function readStoredJson<T>(store: KeyValueStore, key: string): T | undefined {
  const raw = store.getItem(key);

  if (raw == null) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`Stored value for ${key} is not valid JSON`);
  }
}

/** Serialize and write a JSON value. */
export function writeStoredJson(store: KeyValueStore, key: string, value: unknown): void {
  store.setItem(key, JSON.stringify(value));
}

/** Remove a stored key. */
export function removeStoredItem(store: KeyValueStore, key: string): void {
  store.removeItem(key);
}
