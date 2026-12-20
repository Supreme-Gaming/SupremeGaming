import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { SessionService } from '@supremegaming/common/ngx/auth';
import { GameServersService, HostServersService } from '@supremegaming/data-access';
import { UIFormsModule } from '@supremegaming/ui';

import { ArkServerFormComponent } from '../ark-server-form/ark-server-form.component';
import { AtlasServerFormComponent } from '../atlas-server-form/atlas-server-form.component';
import { AdminServerFormComponent } from './server-form.component';

describe('AdminServerFormComponent', () => {
  let fixture: ComponentFixture<AdminServerFormComponent>;
  let gameServers: { getAdminServer: jest.Mock; createServer: jest.Mock; updateServer: jest.Mock };
  let hosts: { getHosts: jest.Mock };
  let sessions: { current: jest.Mock };
  let routeId: string | null;

  async function render(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterTestingModule, UIFormsModule],
      declarations: [AdminServerFormComponent, ArkServerFormComponent, AtlasServerFormComponent],
      providers: [
        { provide: GameServersService, useValue: gameServers },
        { provide: HostServersService, useValue: hosts },
        { provide: SessionService, useValue: sessions },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(routeId ? { id: routeId } : {}),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminServerFormComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    routeId = null;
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

    const host: HTMLSelectElement = fixture.nativeElement.querySelector('[formcontrolname="host"]');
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
    expect(rconpass.value).toBe('secret');
    expect(directory.value).toBe('/opt/ark');
  });

  it('returns to the list when the admin server cannot be loaded', async () => {
    routeId = 'missing';
    gameServers.getAdminServer.mockReturnValue(throwError(() => ({ status: 404 })));

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterTestingModule, UIFormsModule],
      declarations: [AdminServerFormComponent, ArkServerFormComponent, AtlasServerFormComponent],
      providers: [
        { provide: GameServersService, useValue: gameServers },
        { provide: HostServersService, useValue: hosts },
        { provide: SessionService, useValue: sessions },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: routeId }),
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

    const headingCancel = fixture.nativeElement.querySelector('.page-heading .cancel, .page-heading button');
    const actions: HTMLElement = fixture.nativeElement.querySelector('.form-actions');
    const labels = Array.from(actions.querySelectorAll('supremegaming-button')).map((button: HTMLElement) =>
      button.textContent?.replace(/\s+/g, ' ').trim()
    );

    expect(headingCancel).toBeNull();
    expect(labels[0]).toContain('Cancel');
    expect(labels[1]).toContain('Create server');
    expect(actions.querySelector('supremegaming-button.medium')).not.toBeNull();
  });
});
