import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';

import { ServerOverviewComponent } from './server-overview.component';

describe('ServerOverviewComponent', () => {
  let component: ServerOverviewComponent;
  let fixture: ComponentFixture<ServerOverviewComponent>;

  const server: GameServer = {
    host: 'play.supremegaming.gg',
    port: 28034,
    rcon_port: 28035,
    map_name: 'Aberration PVE',
    game: 'ark',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServerOverviewComponent],
      providers: [
        {
          provide: ServersService,
          useValue: {
            getServerStatus: () => of('online'),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ServerOverviewComponent);
    component = fixture.componentInstance;
    component.server = server;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the map name, address, and join action', () => {
    expect(fixture.nativeElement.textContent).toContain('Aberration PVE');
    expect(fixture.nativeElement.textContent).toContain('play.supremegaming.gg:28034');
    expect(fixture.nativeElement.querySelector('.join-button')).not.toBeNull();
  });

  it('uses the shared public card component', () => {
    const card: HTMLElement = fixture.nativeElement.querySelector('supremegaming-card');
    const joinIcon: HTMLElement = fixture.nativeElement.querySelector('.join-button .material-icons');

    expect(card).not.toBeNull();
    expect(card.classList).toContain('hover');
    expect(joinIcon).not.toBeNull();
    expect(joinIcon.textContent.trim()).toBe('play_circle');
  });
});
