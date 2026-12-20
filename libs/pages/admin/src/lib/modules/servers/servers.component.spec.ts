import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';

import { SessionService } from '@supremegaming/common/ngx/auth';
import { GameServersService, HostServersService } from '@supremegaming/data-access';
import { UiDashboardModule } from '@supremegaming/ui';

import { ArkServerFormComponent } from './ark-server-form.component';
import { AtlasServerFormComponent } from './atlas-server-form.component';
import { AdminServersComponent } from './servers.component';

describe('AdminServersComponent', () => {
  let fixture: ComponentFixture<AdminServersComponent>;
  let gameServers: { getServers: jest.Mock; createServer: jest.Mock };
  let hosts: { getHosts: jest.Mock };
  let sessions: { current: jest.Mock };

  beforeEach(async () => {
    gameServers = {
      getServers: jest.fn(() =>
        of([
          {
            id: 'server-1',
            host: 'host-1',
            port: 7777,
            rconport: 27020,
            game: 'ark-ascended',
            mapName: 'TheIsland_WP',
          },
        ])
      ),
      createServer: jest.fn(() => of({ id: 'server-2' })),
    };
    hosts = {
      getHosts: jest.fn(() => of([{ id: 'host-1', hostname: 'box-1' }])),
    };
    sessions = {
      current: jest.fn(() => of({ id: 'user-1', permissions: ['admin.view', 'server.create', 'host.view'] })),
    };

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, ReactiveFormsModule, UiDashboardModule],
      declarations: [AdminServersComponent, ArkServerFormComponent, AtlasServerFormComponent],
      providers: [
        { provide: GameServersService, useValue: gameServers },
        { provide: HostServersService, useValue: hosts },
        { provide: SessionService, useValue: sessions },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminServersComponent);
    fixture.detectChanges();
  });

  it('lists map name, game type, and port', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('TheIsland_WP');
    expect(text).toContain('ark-ascended');
    expect(text).toContain('7777');
    expect(text).toContain('box-1');
  });

  it('shows the ARK form without Atlas fields', () => {
    fixture.componentInstance.selectGame('ark-ascended');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[formcontrolname="serverDirectory"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="atlasRedisHost"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="clusterKey"]')).toBeNull();
  });

  it('shows the Atlas form without ARK directory fields', () => {
    fixture.componentInstance.selectGame('atlas');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[formcontrolname="clusterKey"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="atlasRedisHost"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="serverDirectory"]')).toBeNull();
  });

  it('disables the create form without server.create', () => {
    sessions.current.mockReturnValue(of({ id: 'user-1', permissions: ['admin.view', 'host.view'] }));
    fixture = TestBed.createComponent(AdminServersComponent);
    fixture.detectChanges();
    fixture.componentInstance.selectGame('ark-ascended');
    fixture.detectChanges();

    const host: HTMLSelectElement = fixture.nativeElement.querySelector('[formcontrolname="host"]');
    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect(host.disabled).toBe(true);
    expect(submit.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('server.create');
  });

  it('keeps submit disabled until the active form is valid', () => {
    fixture.componentInstance.selectGame('ark-evolved');
    fixture.detectChanges();

    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect(submit.disabled).toBe(true);

    fixture.componentInstance.arkForm.setValue({
      host: '507f191e810c19729de860ea',
      port: 7777,
      rconport: 27020,
      rconpass: 'secret',
      mapName: '',
      shouldProcess: false,
      serverDirectory: '',
      serverAltDir: '',
    });
    fixture.detectChanges();

    expect(submit.disabled).toBe(false);
  });
});
