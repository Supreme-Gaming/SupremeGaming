import { Component, Optional, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

import { BrnDialogRef } from '@spartan-ng/brain/dialog';
import { HlmAlertImports } from '@supremegaming/ui/helm/alert';
import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmDialogImports } from '@supremegaming/ui/helm/dialog';

import { AtlasImportSession } from '../../atlas-import.session';
import { parseAtlasGridImport } from '../../atlas-grid-import';
import { AdminGame, AdminGameTypeSelectComponent } from '../game-type-select/game-type-select.component';

@Component({
  selector: 'supremegaming-server-import-dialog',
  templateUrl: './server-import-dialog.component.html',
  styleUrls: ['./server-import-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [HlmDialogImports, HlmButtonImports, HlmAlertImports, AdminGameTypeSelectComponent],
})
export class ServerImportDialogComponent {
  public selectedGame: AdminGame | '' = '';
  public serverGridFile?: File;
  public serverOnlyFile?: File;
  public errorMessage = '';

  constructor(
    private readonly session: AtlasImportSession,
    private readonly router: Router,
    @Optional() private readonly dialogRef?: BrnDialogRef<unknown>
  ) {}

  public get isAtlas(): boolean {
    return this.selectedGame === 'atlas';
  }

  public get isUnsupportedGame(): boolean {
    return this.selectedGame === 'ark-ascended' || this.selectedGame === 'ark-evolved';
  }

  public get canContinue(): boolean {
    return this.isAtlas && this.serverGridFile != null && this.serverOnlyFile != null;
  }

  public selectGame(game: AdminGame | ''): void {
    this.selectedGame = game;
    this.errorMessage = '';
  }

  public async chooseServerGrid(file: File): Promise<void> {
    this.serverGridFile = file;
    this.errorMessage = '';
  }

  public async chooseServerOnly(file: File): Promise<void> {
    this.serverOnlyFile = file;
    this.errorMessage = '';
  }

  public onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  public async onServerGridDropped(event: DragEvent): Promise<void> {
    event.preventDefault();
    await this.chooseServerGrid(this.readDroppedFile(event, 'ServerGrid.json is required'));
  }

  public async onServerOnlyDropped(event: DragEvent): Promise<void> {
    event.preventDefault();
    await this.chooseServerOnly(this.readDroppedFile(event, 'ServerGrid.ServerOnly.json is required'));
  }

  public async onServerGridSelected(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];

    if (!file) {
      throw new Error('ServerGrid.json is required');
    }

    await this.chooseServerGrid(file);
  }

  public async onServerOnlySelected(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];

    if (!file) {
      throw new Error('ServerGrid.ServerOnly.json is required');
    }

    await this.chooseServerOnly(file);
  }

  private readDroppedFile(event: DragEvent, message: string): File {
    const file = event.dataTransfer?.files?.[0];

    if (!file) {
      throw new Error(message);
    }

    return file;
  }

  public async continueImport(): Promise<void> {
    if (!this.canContinue || !this.serverGridFile || !this.serverOnlyFile) {
      throw new Error('Atlas import requires ServerGrid.json and ServerGrid.ServerOnly.json');
    }

    try {
      const drafts = parseAtlasGridImport(
        this.serverGridFile.name,
        await readFileText(this.serverGridFile),
        this.serverOnlyFile.name,
        await readFileText(this.serverOnlyFile)
      );
      this.session.setDrafts(drafts);
      this.dialogRef?.close();
      await this.router.navigate(['/admin/servers/new'], { queryParams: { import: 'atlas' } });
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'Unable to parse Atlas grid files';
    }
  }
}

async function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read file'));
    reader.readAsText(file);
  });
}
