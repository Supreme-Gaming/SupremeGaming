import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { GameServer, PlayerLookup } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';

import { OnlinePlayerListComponent } from './online-player-list.component';

describe('OnlinePlayerListComponent', () => {
  let component: OnlinePlayerListComponent;
  let fixture: ComponentFixture<OnlinePlayerListComponent>;
  let serversService: { getOnlinePlayers: jest.Mock };

  const server: GameServer = {
    host: 'play.supremegaming.gg',
    port: 28034,
    rcon_port: 18034,
    map_name: 'TheIsland',
    game: 'ark',
  };

  const player: PlayerLookup = {
    id: 'player-doc',
    serverId: 'server',
    game: 'ark-evolved',
    playerId: 1,
    characterName: 'Ada',
    level: 42,
    steamId: '76561198000000000',
    tribeId: 9,
    tribeName: 'Pack',
    tribeDocumentId: 'tribe-doc',
    mapName: 'TheIsland',
  };

  beforeEach(async () => {
    serversService = {
      getOnlinePlayers: jest.fn(() => of([player])),
    };

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, OnlinePlayerListComponent],
      providers: [{ provide: ServersService, useValue: serversService }],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(OnlinePlayerListComponent);
    component = fixture.componentInstance;
    component.servers = [server];
    component.game = 'ark-evolved';
    component.columnsVisible = ['characterName', 'level', 'tribeName', 'mapName'];
    component.columnLabels = ['Survivor Name', 'Level', 'Tribe Name', 'Map'];
    component.playerDetailsRoute = './survivors';
    component.tribeDetailsRoute = './tribes';
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders online players in a Helm table and keeps the current column labels', () => {
    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
    expect(text).toContain('Survivor Name');
    expect(text).toContain('Level');
    expect(text).toContain('Tribe Name');
    expect(text).toContain('Map');
    expect(text).toContain('Ada');
  });
});
