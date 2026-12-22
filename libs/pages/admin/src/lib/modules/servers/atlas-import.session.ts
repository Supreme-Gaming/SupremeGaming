import { Inject, Injectable, Optional } from '@angular/core';

import { KeyValueStore, readStoredJson, removeStoredItem, writeStoredJson } from '@supremegaming/utilities/local-storage';

import { AtlasImportDraft } from './atlas-grid-import';
import { AdminGame } from './components/game-type-select/game-type-select.component';

export const SERVER_DRAFT_STORE = 'supremegaming.serverDraftStore';

const IMPORT_DRAFTS_KEY = 'supremegaming.admin.server-import-drafts';
const CREATE_DRAFT_KEY = 'supremegaming.admin.server-create-draft';

export interface ServerCreateDraft {
  game: AdminGame | '';
  values: Record<string, unknown>;
}

@Injectable({
  providedIn: 'root',
})
export class AtlasImportSession {
  private readonly store: KeyValueStore;

  constructor(@Optional() @Inject(SERVER_DRAFT_STORE) store?: KeyValueStore | null) {
    this.store = store ?? localStorage;
  }

  public setDrafts(drafts: AtlasImportDraft[]): void {
    writeStoredJson(this.store, IMPORT_DRAFTS_KEY, drafts);
  }

  public getDrafts(): AtlasImportDraft[] {
    return readStoredJson<AtlasImportDraft[]>(this.store, IMPORT_DRAFTS_KEY) ?? [];
  }

  public setCreateDraft(draft: ServerCreateDraft): void {
    writeStoredJson(this.store, CREATE_DRAFT_KEY, draft);
  }

  public getCreateDraft(): ServerCreateDraft | undefined {
    return readStoredJson<ServerCreateDraft>(this.store, CREATE_DRAFT_KEY);
  }

  public clear(): void {
    removeStoredItem(this.store, IMPORT_DRAFTS_KEY);
  }

  public clearAll(): void {
    this.clear();
    removeStoredItem(this.store, CREATE_DRAFT_KEY);
  }
}
