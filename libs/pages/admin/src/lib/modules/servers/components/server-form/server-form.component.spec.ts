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

function hostSelect(root: HTMLElement): HTMLSelectElement {
  const field = root.querySelector('[formcontrolname="host"]') as HTMLElement;
  return (field.matches('select') ? field : field.querySelector('select')) as HTMLSelectElement;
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
      imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterTestingModule, AdminServerFormComponent, ArkServerFormComponent, AtlasServerFormComponent, AdminGameTypeSelectComponent],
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
    expect(fixture.nativeElement.querySelector('[hlmField], [data-slot="field"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]')).not.toBeNull();
  });

  it('shows the Atlas form without ARK directory fields', async () => {
    await render();
    fixture.componentInstance.selectGame('atlas');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[formcontrolname="clusterKey"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="atlasRedisHost"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="serverDirectory"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[hlmField], [data-slot="field"]')).not.toBeNull();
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

    const host = hostSelect(fixture.nativeElement);
    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect(host.disabled).toBe(true);
    expect(submit.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('server.create');
  });

  it('prefills the edit form from the admin server record', async () => {
    routeId = 'server-1';
    await render();

    const rconpass: HTMLInputElement = fixture.nativeElement.querySelector('[formcontrolname="rconpass"]');
    const directory: HTMLInputElement = fixture.nativeElement.querySelector('[formcontrolname="serverDirectory"]');

    expect(gameServers.getAdminServer).toHaveBeenCalledWith('server-1');
    expect(fixture.nativeElement.textContent).toContain('Edit game server');
    expect(fixture.nativeElement.textContent).not.toContain('Select a game');
    expect(rconpass.type).toBe('password');
    expect(rconpass.value).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain('secret');
    expect(directory.value).toBe('/opt/ark');
  });

  it('enables edit Save when the write-only RCON password is left blank', async () => {
    routeId = 'server-1';
    await render();

    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect((fixture.nativeElement.querySelector('[formcontrolname="rconpass"]') as HTMLInputElement).value).toBe('');
    expect(submit.disabled).toBe(false);
  });

  it('omits a blank RCON password from the edit update payload', async () => {
    routeId = 'server-1';
    await render();

    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(gameServers.updateServer).toHaveBeenCalledTimes(1);
    expect(gameServers.updateServer.mock.calls[0][0]).toBe('server-1');
    expect(gameServers.updateServer.mock.calls[0][1]).not.toHaveProperty('rconpass');
  });

  it('sends a new RCON password on edit save', async () => {
    routeId = 'server-1';
    await render();

    const form = fixture.debugElement.query((node) => node.componentInstance instanceof ArkServerFormComponent)
      .componentInstance as ArkServerFormComponent;
    form.form.patchValue({ rconpass: 'next-secret' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(gameServers.updateServer).toHaveBeenCalledWith(
      'server-1',
      expect.objectContaining({ rconpass: 'next-secret' })
    );
  });

  it('returns to the list when the admin server cannot be loaded', async () => {
    routeId = 'missing';
    gameServers.getAdminServer.mockReturnValue(throwError(() => ({ status: 404 })));

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterTestingModule, AdminServerFormComponent, ArkServerFormComponent, AtlasServerFormComponent, AdminGameTypeSelectComponent],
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

    const headingCancel = fixture.nativeElement.querySelector('h2 button, h2 a');
    const actions: HTMLElement = fixture.nativeElement.querySelector('.form-actions');
    const buttons = Array.from(actions.querySelectorAll('button[hlmBtn]')) as HTMLButtonElement[];

    expect(headingCancel).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-button')).toBeNull();
    expect(buttons[0].textContent).toContain('Cancel');
    expect(buttons[1].textContent).toContain('Create server');
  });

  it('shows create API errors in a Helm alert', async () => {
    gameServers.createServer.mockReturnValue(
      throwError(() => ({ error: { message: 'Port already in use' }, message: 'Http failure' }))
    );
    await render();
    fixture.componentInstance.selectGame('ark-ascended');
    fixture.detectChanges();

    const form = fixture.debugElement.query((node) => node.componentInstance instanceof ArkServerFormComponent)
      .componentInstance as ArkServerFormComponent;
    form.form.patchValue({
      host: '507f191e810c19729de860ea',
      port: 7777,
      rconport: 27020,
      rconpass: 'secret',
    });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Port already in use');
    expect(fixture.nativeElement.querySelector('hlm-alert, [hlmAlert], [data-slot="alert"]')).toBeTruthy();
  });

  it('renders one Atlas form per import draft and hides per-form Create', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Import Atlas servers');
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
    const body: HTMLElement | null = fixture.nativeElement.querySelector('[data-import-accordion-body]');

    expect(fixture.nativeElement.querySelector('[hlmAccordion], hlm-accordion, [data-slot="accordion"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[cdkAccordion], [cdkaccordion]')).toBeNull();
    expect(items).toHaveLength(2);
    expect(headers[0]).toContain('A1');
    expect(headers[0]).toContain('57500');
    expect(headers[1]).toContain('B3');
    expect(headers[1]).toContain('57518');
    expect(headers[0]).toContain('expand_more');
    expect(body?.getAttribute('data-state')).toBe('closed');
  });

  it('keeps import Save disabled until every form is valid', async () => {
    importQuery = 'atlas';
    await render();
    importSession.setDrafts(drafts);
    fixture.componentInstance.ngOnInit();
    fixture.detectChanges();

    const save: HTMLButtonElement = fixture.nativeElement.querySelector('[data-import-save]');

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
    fixture.nativeElement.querySelector('[data-import-save]').click();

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
    expect((fixture.nativeElement.querySelector('[formcontrolname="mapName"]') as HTMLInputElement).value).toBe('A1');
    expect((fixture.nativeElement.querySelector('[formcontrolname="port"]') as HTMLInputElement).value).toBe('57500');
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

    expect((fixture.nativeElement.querySelector('[formcontrolname="rconpass"]') as HTMLInputElement).value).toBe(
      'kept-secret'
    );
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
