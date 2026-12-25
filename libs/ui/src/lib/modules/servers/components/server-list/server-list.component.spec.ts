import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';

import { ServerListComponent } from './server-list.component';

describe('ServerListComponent', () => {
  let component: ServerListComponent;
  let fixture: ComponentFixture<ServerListComponent>;

  const servers: GameServer[] = [
    {
      host: 'play.supremegaming.gg',
      port: 28034,
      rcon_port: 18034,
      map_name: 'Aberration PVE',
      game: 'ark',
    },
    {
      host: 'play.supremegaming.gg',
      port: 28036,
      rcon_port: 18036,
      map_name: 'Center PVE',
      game: 'ark',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServerListComponent],
      providers: [
        {
          provide: ServersService,
          useValue: { getServerStatus: jest.fn(() => of('online')) },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ServerListComponent);
    component = fixture.componentInstance;
    component.servers = servers;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders each server on a Helm card and keeps map name, join address, and status labels', () => {
    const text = fixture.nativeElement.textContent;
    const cards = fixture.nativeElement.querySelectorAll('[hlmCard], hlm-card');
    const joinLinks = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];

    expect(cards.length).toBe(2);
    expect(text).toContain('Aberration PVE');
    expect(text).toContain('Center PVE');
    expect(text).toContain('play.supremegaming.gg:28034');
    expect(text).toContain('play.supremegaming.gg:28036');
    expect(text).toContain('Server is online');
    expect(joinLinks.some((link) => link.getAttribute('href') === 'steam://connect/play.supremegaming.gg:28034')).toBe(
      true
    );
    expect(fixture.nativeElement.querySelectorAll('supremegaming-copy').length).toBe(2);
    expect(fixture.nativeElement.querySelector('.status-dot')).toBeNull();
  });

  it('keeps the requested column width', () => {
    component.columnWidth = 2;
    fixture.detectChanges();

    expect(fixture.nativeElement.style.gridTemplateColumns).toBe('repeat(2, 1fr)');
  });

  it('hides status labels when queryStatus is false', () => {
    component.queryStatus = false;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aberration PVE');
    expect(fixture.nativeElement.textContent).toContain('play.supremegaming.gg:28034');
    expect(fixture.nativeElement.querySelector('[hlmBadge], hlm-badge, [data-slot="badge"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Server is online');
  });
});
