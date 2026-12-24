import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';

import { ServerOverviewComponent } from './server-overview.component';

describe('ServerOverviewComponent', () => {
  let component: ServerOverviewComponent;
  let fixture: ComponentFixture<ServerOverviewComponent>;
  let serversService: { getServerStatus: jest.Mock };

  const server: GameServer = {
    host: 'play.supremegaming.gg',
    port: 28034,
    rcon_port: 18034,
    map_name: 'Aberration PVE',
    game: 'ark',
  };

  beforeEach(async () => {
    serversService = {
      getServerStatus: jest.fn(() => of('online')),
    };

    await TestBed.configureTestingModule({
      imports: [ServerOverviewComponent],
      providers: [{ provide: ServersService, useValue: serversService }],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ServerOverviewComponent);
    component = fixture.componentInstance;
    component.server = server;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the map name, join address, and status on a Helm card', () => {
    const text = fixture.nativeElement.textContent;
    const joinLinks = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];
    const steamJoin = joinLinks.find((link) => link.getAttribute('href')?.startsWith('steam://connect/'));
    const badge = fixture.nativeElement.querySelector('[hlmBadge], hlm-badge, [data-slot="badge"]');

    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card')).not.toBeNull();
    expect(text).toContain('Aberration PVE');
    expect(text).toContain('play.supremegaming.gg:28034');
    expect(text).toContain('Server is online');
    expect(badge).not.toBeNull();
    expect(badge.classList.contains('bg-success')).toBe(true);
    expect(steamJoin?.getAttribute('href')).toBe('steam://connect/play.supremegaming.gg:28034');
    expect(fixture.nativeElement.querySelector('supremegaming-copy')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.status-dot')).toBeNull();
    expect(fixture.nativeElement.querySelector('.join-button')).toBeNull();
  });

  it('marks offline servers with failure styling', () => {
    serversService.getServerStatus.mockReturnValue(of('offline'));
    fixture = TestBed.createComponent(ServerOverviewComponent);
    component = fixture.componentInstance;
    component.server = server;
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('[hlmBadge], hlm-badge, [data-slot="badge"]');

    expect(fixture.nativeElement.textContent).toContain('Server is offline');
    expect(badge.classList.contains('bg-failure')).toBe(true);
    expect(badge.classList.contains('bg-success')).toBe(false);
  });

  it('keeps busy servers on the default badge', () => {
    serversService.getServerStatus.mockReturnValue(of('busy'));
    fixture = TestBed.createComponent(ServerOverviewComponent);
    component = fixture.componentInstance;
    component.server = server;
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('[hlmBadge], hlm-badge, [data-slot="badge"]');

    expect(fixture.nativeElement.textContent).toContain('Server is busy. Try again later.');
    expect(badge.classList.contains('bg-success')).toBe(false);
    expect(badge.classList.contains('bg-failure')).toBe(false);
  });

  it('hides status when queryStatus is false', () => {
    component.queryStatus = false;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aberration PVE');
    expect(fixture.nativeElement.textContent).toContain('play.supremegaming.gg:28034');
    expect(fixture.nativeElement.querySelector('[hlmBadge], hlm-badge, [data-slot="badge"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Server is online');
  });
});
