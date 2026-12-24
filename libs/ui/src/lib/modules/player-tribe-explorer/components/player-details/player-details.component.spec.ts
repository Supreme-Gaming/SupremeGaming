import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';

import { PlayerDetailsComponent } from './player-details.component';

describe('PlayerDetailsComponent', () => {
  let component: PlayerDetailsComponent;
  let fixture: ComponentFixture<PlayerDetailsComponent>;
  let playersService: {
    getPlayer: jest.Mock;
    searchPlayersBySteamId: jest.Mock;
    searchPlayersForGame: jest.Mock;
  };

  const player: PlayerLookup = {
    id: 'player-doc',
    serverId: 'server',
    game: 'atlas',
    playerId: 1,
    characterName: 'Ada',
    steamId: '76561198000000000',
    tribeId: null,
    tribeName: null,
    tribeDocumentId: null,
    mapName: 'A1',
    fileUpdated: '2026-12-24T12:00:00.000Z',
  };

  const related: PlayerLookup = {
    ...player,
    id: 'related-doc',
    playerId: 2,
    characterName: 'Grace',
  };

  beforeEach(async () => {
    playersService = {
      getPlayer: jest.fn().mockReturnValue(of(player)),
      searchPlayersBySteamId: jest.fn().mockReturnValue(of([player, related])),
      searchPlayersForGame: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, PlayerDetailsComponent],
      providers: [{ provide: PlayersService, useValue: playersService }],
    }).compileComponents();

    fixture = TestBed.createComponent(PlayerDetailsComponent);
    component = fixture.componentInstance;
    component.game = 'atlas';
    component.playerId = of(player.id);
    component.showCount = false;
    component.columnsVisible = ['characterName', 'mapName', 'fileUpdated'];
    component.columnLabels = ['Pathfinder Name', 'Grid', 'Last Online'];
    component.playerDetailsRoute = '../../pathfinders';
    component.tribeDetailsRoute = '../../companies';
  });

  it('loads an atlas player by document id', () => {
    let loaded: PlayerLookup | null = null;

    component.ngOnInit();
    component.player.subscribe((value) => {
      loaded = value;
    });

    expect(playersService.getPlayer).toHaveBeenCalledWith(player.id);
    expect(playersService.searchPlayersForGame).not.toHaveBeenCalled();
    expect(loaded).toEqual(player);
  });

  it('loads related atlas characters by steam id', () => {
    let relatedCharacters: Array<PlayerLookup> = [];

    component.ngOnInit();
    component.entities.subscribe((value) => {
      relatedCharacters = value;
    });

    expect(playersService.searchPlayersBySteamId).toHaveBeenCalledWith('atlas', player.steamId);
    expect(playersService.searchPlayersForGame).not.toHaveBeenCalled();
    expect(relatedCharacters).toEqual([related]);
  });

  it('renders related characters in a Helm table and keeps the current column labels', () => {
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Ada');
    expect(text).toContain('Related Characters');
    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
    expect(text).toContain('Pathfinder Name');
    expect(text).toContain('Grid');
    expect(text).toContain('Last Online');
    expect(text).toContain('Grace');
  });
});
