import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { BrnDialogRef } from '@spartan-ng/brain/dialog';

import { AtlasImportSession } from '../../atlas-import.session';
import { AdminGameTypeSelectComponent } from '../game-type-select/game-type-select.component';
import { ServerImportDialogComponent } from './server-import-dialog.component';

describe('ServerImportDialogComponent', () => {
  let fixture: ComponentFixture<ServerImportDialogComponent>;
  let session: AtlasImportSession;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, RouterTestingModule, ServerImportDialogComponent, AdminGameTypeSelectComponent],
      providers: [{ provide: BrnDialogRef, useValue: { dialogId: 1, close: jest.fn() } }],
    }).compileComponents();

    fixture = TestBed.createComponent(ServerImportDialogComponent);
    localStorage.clear();
    session = TestBed.inject(AtlasImportSession);
    session.clear();
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  function selectGame(game: string): void {
    fixture.componentInstance.selectGame(game as never);
    fixture.detectChanges();
  }

  it('renders Helm dialog chrome instead of the domain dialog', () => {
    expect(fixture.nativeElement.querySelector('supremegaming-dialog')).toBeNull();
    expect(fixture.nativeElement.querySelector('hlm-dialog, [hlmDialogTitle], [data-slot="dialog-title"]')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Import game servers');
  });

  it('shows unsupported copy for ARK games', () => {
    selectGame('ark-ascended');

    expect(fixture.nativeElement.textContent).toContain('Import is currently not supported for this game.');
  });

  it('keeps Continue disabled until both Atlas files are chosen', () => {
    selectGame('atlas');

    const continueButton: HTMLButtonElement = fixture.nativeElement.querySelector('[data-import-continue]');

    expect(continueButton).toBeTruthy();
    expect(continueButton.disabled).toBe(true);
  });

  it('renders Atlas drop zones instead of bare file labels', () => {
    selectGame('atlas');

    expect(fixture.nativeElement.querySelector('[data-drop-server-grid]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-drop-server-only]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-import-continue]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Drag and Drop or Browse to Upload');
    expect(fixture.nativeElement.textContent).toContain('Supported format: json');
  });

  it('accepts a dropped ServerGrid.json and shows the file name', async () => {
    selectGame('atlas');
    const zone: HTMLElement = fixture.nativeElement.querySelector('[data-drop-server-grid]');
    const file = new File(['{}'], 'ServerGrid.json', { type: 'application/json' });
    const drop = new Event('drop');
    Object.defineProperty(drop, 'dataTransfer', { value: { files: [file] } });

    zone.dispatchEvent(drop);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.serverGridFile?.name).toBe('ServerGrid.json');
    expect(fixture.nativeElement.textContent).toContain('ServerGrid.json');
  });

  it('keeps parse errors in the dialog', async () => {
    selectGame('atlas');
    await fixture.componentInstance.chooseServerGrid(new File(['{}'], 'ServerGrid.json', { type: 'application/json' }));
    await fixture.componentInstance.chooseServerOnly(
      new File(['{}'], 'ServerGrid.ServerOnly.json', { type: 'application/json' })
    );
    fixture.detectChanges();

    await fixture.componentInstance.continueImport();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('WorldAtlasId is required');
    expect(fixture.nativeElement.querySelector('hlm-alert, [hlmAlert], [data-slot="alert"]')).toBeTruthy();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('stores drafts and navigates to Atlas import after a successful parse', async () => {
    selectGame('atlas');
    await fixture.componentInstance.chooseServerGrid(
      new File(
        [JSON.stringify({ WorldAtlasId: '258456753159469', servers: [{ gridX: 0, gridY: 0, port: 57500 }] })],
        'ServerGrid.json',
        { type: 'application/json' }
      )
    );
    await fixture.componentInstance.chooseServerOnly(
      new File(
        [JSON.stringify({ DatabaseConnections: [{ Name: 'Default', URL: '10.0.0.111', Port: 6379, Password: 'x' }] })],
        'ServerGrid.ServerOnly.json',
        { type: 'application/json' }
      )
    );
    fixture.detectChanges();

    await fixture.componentInstance.continueImport();

    expect(session.getDrafts()).toEqual([
      {
        game: 'atlas',
        port: 57500,
        mapName: 'A1',
        clusterKey: '258456753159469',
        shouldProcess: false,
        atlasRedisHost: '10.0.0.111',
        atlasRedisPort: 6379,
        atlasRedisPassword: 'x',
      },
    ]);
    expect(router.navigate).toHaveBeenCalledWith(['/admin/servers/new'], { queryParams: { import: 'atlas' } });
  });
});
