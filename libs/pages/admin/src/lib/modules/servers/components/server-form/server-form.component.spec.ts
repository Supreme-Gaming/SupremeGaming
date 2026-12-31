import { CdkAccordionModule } from '@angular/cdk/accordion';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { SessionService } from '@supremegaming/common/ngx/auth';
import { GameServersService, HostServersService } from '@supremegaming/data-access';

import { AtlasImportDraft } from '../../atlas-grid-import';
import { AtlasImportSession } from '../../atlas-import.session';
import { ArkServerFormComponent } from '../ark-server-form/ark-server-form.component';
import { AtlasServerFormComponent } from '../atlas-server-form/atlas-server-form.component';
import { AdminGameTypeSelectComponent } from '../game-type-select/game-type-select.component';
import { AdminServerFormComponent } from './server-form.component';

function nativeField(root: HTMLElement, name: string): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  const host = root.querySelector(`[formcontrolname="${name}"]`);
  const native = host?.querySelector('input, select, textarea') as
    | HTMLInputElement
    | HTMLSelectElement
    | HTMLTextAreaElement
    | null;

  if (!native) {
    throw new Error(`Missing native control for ${name}`);
  }

  return native;
}

function fieldValue(root: HTMLElement, name: string): string {
  return nativeField(root, name).value;
}

describe('AdminServerFormComponent', () => {
  let fixture: ComponentFixture<AdminServerFormComponent>;
  let gameServers: { getAdminServer: jest.Mock; createServer: jest.Mock; createServers: jest.Mock; updateServer: jest.Mock };
  let hosts: { getHosts: jest.Mock };
  let sessions: { current: jest.Mock };
  let routeId: string | null;
  let importQuery: string | null;
  let importSession: AtlasImportSession;

  const drafts: AtlasImportDraft[] = [
    {
      game: 'atlas',
      port: 57500,
      mapName: 'A1',
      clusterKey: '258456753159469',
      shouldProcess: false,
      atlasRedisHost: '10.0.0.111',
      atlasRedisPort: 6379,
    },
    {
      game: 'atlas',
      port: 57518,
      mapName: 'B3',
      clusterKey: '258456753159469',
      shouldProcess: false,
      atlasRedisHost: '10.0.0.111',
      atlasRedisPort: 6379,
    },
  ];

  async function render(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterTestingModule, CdkAccordionModule, AdminServerFormComponent, ArkServerFormComponent, AtlasServerFormComponent, AdminGameTypeSelectComponent],
      providers: [
        { provide: GameServersService, useValue: gameServers },
        { provide: HostServersService, useValue: hosts },
        { provide: SessionService, useValue: sessions },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(routeId ? { id: routeId } : {}),
              queryParamMap: convertToParamMap(importQuery ? { import: importQuery } : {}),
            },
          },
        },
      ],
    }).compileComponents();

    importSession = TestBed.inject(AtlasImportSession);
    fixture = TestBed.createComponent(AdminServerFormComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    routeId = null;
    importQuery = null;
    gameServers = {
      getAdminServer: jest.fn(() =>
        of({
          id: 'server-1',
          host: '507f191e810c19729de860ea',
          port: 7777,
          rconport: 27020,
          game: 'ark-ascended',
          rconpass: 'secret',
          mapName: 'TheIsland_WP',
          shouldProcess: true,
          serverDirectory: '/opt/ark',
        })
      ),
      createServer: jest.fn(() => of({ id: 'server-2' })),
      createServers: jest.fn(() => of([{ id: 'server-2' }, { id: 'server-3' }])),
      updateServer: jest.fn(() => of({ id: 'server-1' })),
    };
    hosts = {
      getHosts: jest.fn(() => of([{ id: '507f191e810c19729de860ea', hostname: 'box-1' }])),
    };
    sessions = {
      current: jest.fn(() => of({ id: 'user-1', permissions: ['admin.view', 'server.create', 'server.update'] })),
    };
  });

  it('shows the ARK form without Atlas fields', async () => {
    await render();
    fixture.componentInstance.selectGame('ark-ascended');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[formcontrolname="serverDirectory"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="atlasRedisHost"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="clusterKey"]')).toBeNull();
  });

  it('shows the Atlas form without ARK directory fields', async () => {
    await render();
    fixture.componentInstance.selectGame('atlas');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[formcontrolname="clusterKey"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="atlasRedisHost"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="serverDirectory"]')).toBeNull();
  });

  it('keeps submit disabled until the active form is valid', async () => {
    await render();
    fixture.componentInstance.selectGame('ark-evolved');
    fixture.detectChanges();

    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect(submit.disabled).toBe(true);
  });

  it('disables the create form without server.create', async () => {
    sessions.current.mockReturnValue(of({ id: 'user-1', permissions: ['admin.view'] }));
    await render();
    fixture.componentInstance.selectGame('ark-ascended');
    fixture.detectChanges();

    const host = nativeField(fixture.nativeElement, 'host') as HTMLSelectElement;
    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect(host.disabled).toBe(true);
    expect(submit.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('server.create');
  });

  it('prefills the edit form from the admin server record', async () => {
    routeId = 'server-1';
    await render();

    const rconpass = nativeField(fixture.nativeElement, 'rconpass') as HTMLInputElement;
    const directory = nativeField(fixture.nativeElement, 'serverDirectory') as HTMLInputElement;

    expect(gameServers.getAdminServer).toHaveBeenCalledWith('server-1');
    expect(fixture.nativeElement.textContent).toContain('Edit game server');
    expect(fixture.nativeElement.textContent).not.toContain('Select a game');
    expect(rconpass.value).toBe('secret');
    expect(directory.value).toBe('/opt/ark');
  });

  it('returns to the list when the admin server cannot be loaded', async () => {
    routeId = 'missing';
    gameServers.getAdminServer.mockReturnValue(throwError(() => ({ status: 404 })));

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterTestingModule, CdkAccordionModule, AdminServerFormComponent, ArkServerFormComponent, AtlasServerFormComponent, AdminGameTypeSelectComponent],
      providers: [
        { provide: GameServersService, useValue: gameServers },
        { provide: HostServersService, useValue: hosts },
        { provide: SessionService, useValue: sessions },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: routeId }),
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(AdminServerFormComponent);
    fixture.detectChanges();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/servers']);
  });

  it('places Cancel beside the submit button and not in the heading', async () => {
    await render();
    fixture.componentInstance.selectGame('ark-ascended');
    fixture.detectChanges();

    const headerCancel = fixture.nativeElement.querySelector(
      'supremegaming-card-group-header .cancel, supremegaming-card-group-header button'
    );
    const actions: HTMLElement = fixture.nativeElement.querySelector('.form-actions');
    const labels = Array.from(actions.querySelectorAll('supremegaming-button')).map((button: HTMLElement) =>
      button.textContent?.replace(/\s+/g, ' ').trim()
    );

    expect(fixture.nativeElement.querySelector('supremegaming-card-group')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-card-group-header')?.textContent).toContain('Add game server');
    expect(headerCancel).toBeNull();
    expect(labels[0]).toContain('Cancel');
    expect(labels[1]).toContain('Create server');
    expect(actions.querySelector('supremegaming-button.medium')).not.toBeNull();
  });

  it('renders one Atlas form per import draft and hides per-form Create', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Import Atlas servers');
    expect(fixture.nativeElement.querySelector('supremegaming-card-group-header')?.textContent).toContain(
      'Import Atlas servers'
    );
    expect(fixture.nativeElement.querySelector('supremegaming-admin-game-type-select')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('supremegaming-atlas-server-form')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('supremegaming-atlas-server-form .form-actions')).toBeNull();
  });

  it('wraps each imported server in a collapsed accordion with cell and port', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[data-import-accordion-item]');
    const headers = Array.from(fixture.nativeElement.querySelectorAll('[data-import-accordion-header]')).map(
      (header: HTMLElement) => header.textContent?.replace(/\s+/g, ' ').trim()
    );

    expect(items).toHaveLength(2);
    expect(headers[0]).toContain('A1');
    expect(headers[0]).toContain('57500');
    expect(headers[1]).toContain('B3');
    expect(headers[1]).toContain('57518');
    expect(fixture.nativeElement.querySelector('[data-import-accordion-body]')?.hasAttribute('hidden')).toBe(true);
  });

  it('expands and collapses an import draft accordion', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const header: HTMLButtonElement = fixture.nativeElement.querySelector('[data-import-accordion-header]');
    const body: HTMLElement = fixture.nativeElement.querySelector('[data-import-accordion-body]');

    header.click();
    fixture.detectChanges();
    expect(body.hidden).toBe(false);

    header.click();
    fixture.detectChanges();
    expect(body.hidden).toBe(true);
  });

  it('keeps import Save disabled until every form is valid', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const save: HTMLButtonElement = fixture.nativeElement.querySelector('[data-import-save] button');

    expect(save.disabled).toBe(true);
  });

  it('posts every imported server in one bulk request', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const forms = fixture.debugElement.queryAll((node) => node.componentInstance instanceof AtlasServerFormComponent);

    for (const form of forms) {
      form.componentInstance.form.patchValue({
        host: '507f191e810c19729de860ea',
        rconport: 27020,
        rconpass: 'secret',
      });
    }

    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-import-save] button').click();

    expect(gameServers.createServers).toHaveBeenCalledWith({
      servers: [
        expect.objectContaining({ game: 'atlas', port: 57500, mapName: 'A1', host: '507f191e810c19729de860ea' }),
        expect.objectContaining({ game: 'atlas', port: 57518, mapName: 'B3', host: '507f191e810c19729de860ea' }),
      ],
    });
  });

  it('restores stored import drafts when Add is opened without the import query', async () => {
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Import Atlas servers');
    expect(fixture.nativeElement.querySelector('supremegaming-admin-game-type-select')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('supremegaming-atlas-server-form')).toHaveLength(2);
  });

  it('restores a stored create draft when Add is opened without import drafts', async () => {
    await render();
    importSession.setCreateDraft({
      game: 'atlas',
      values: { mapName: 'A1', port: 57500 },
    });
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Add game server');
    expect(fieldValue(fixture.nativeElement, 'mapName')).toBe('A1');
    expect(fieldValue(fixture.nativeElement, 'port')).toBe('57500');
  });

  it('persists import form edits across a later add-page load', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const form = fixture.debugElement.query((node) => node.componentInstance instanceof AtlasServerFormComponent)
      .componentInstance as AtlasServerFormComponent;
    form.form.patchValue({ rconpass: 'kept-secret' });
    fixture.detectChanges();

    expect(importSession.getDrafts()[0].rconpass).toBe('kept-secret');

    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    expect(fieldValue(fixture.nativeElement, 'rconpass')).toBe('kept-secret');
  });

  it('restores a cleared optional Atlas Redis port as empty rather than 0', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const atlasRedisPort = nativeField(fixture.nativeElement, 'atlasRedisPort') as HTMLInputElement;
    atlasRedisPort.value = '';
    atlasRedisPort.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(importSession.getDrafts()[0].atlasRedisPort).toBeNull();

    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    expect(fieldValue(fixture.nativeElement, 'atlasRedisPort')).toBe('');
    expect(fieldValue(fixture.nativeElement, 'atlasRedisPort')).not.toBe('0');
  });

  it('clears stored drafts only after cancel', async () => {
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    fixture.componentInstance.cancel();

    expect(importSession.getDrafts()).toEqual([]);
  });

  it('returns to the list when import is requested without drafts', async () => {
    importQuery = 'atlas';
    await render();
    const router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    importSession.clear();
    fixture.componentInstance.ngOnInit();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/servers']);
  });
});
