import { KeyValueStore } from '@supremegaming/utilities/local-storage';

import { AtlasImportDraft } from './atlas-grid-import';
import { AtlasImportSession } from './atlas-import.session';

const draft: AtlasImportDraft = {
  game: 'atlas',
  port: 57500,
  mapName: 'A1',
  clusterKey: '258456753159469',
  shouldProcess: false,
  atlasRedisHost: '10.0.0.111',
  atlasRedisPort: 6379,
};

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

describe('AtlasImportSession', () => {
  it('stores import drafts in local storage until they are cleared', () => {
    const store = new MemoryStore();
    const session = new AtlasImportSession(store);

    session.setDrafts([draft]);

    expect(session.getDrafts()).toEqual([draft]);
    expect(new AtlasImportSession(store).getDrafts()).toEqual([draft]);

    session.clear();

    expect(session.getDrafts()).toEqual([]);
    expect(new AtlasImportSession(store).getDrafts()).toEqual([]);
  });

  it('stores a create draft until clearAll', () => {
    const store = new MemoryStore();
    const session = new AtlasImportSession(store);

    session.setCreateDraft({ game: 'atlas', values: { mapName: 'A1' } });

    expect(session.getCreateDraft()).toEqual({ game: 'atlas', values: { mapName: 'A1' } });

    session.clearAll();

    expect(session.getCreateDraft()).toBeUndefined();
    expect(session.getDrafts()).toEqual([]);
  });
});
