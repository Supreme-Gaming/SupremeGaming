import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { compile } from 'sass';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';

import { ServerOverviewComponent } from './server-overview.component';

describe('ServerOverviewComponent', () => {
  let component: ServerOverviewComponent;
  let fixture: ComponentFixture<ServerOverviewComponent>;
  let styleElement: HTMLStyleElement;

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

    const compiled = compile(join(__dirname, 'server-overview.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(ServerOverviewComponent);
    component = fixture.componentInstance;
    component.server = server;
    fixture.detectChanges();
  });

  afterEach(() => {
    styleElement.remove();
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

  it('spaces the status dot from the server title', () => {
    const name: HTMLElement = fixture.nativeElement.querySelector('.server-name');

    expect(['1rem', '16px']).toContain(getComputedStyle(name).marginRight);
  });
});

