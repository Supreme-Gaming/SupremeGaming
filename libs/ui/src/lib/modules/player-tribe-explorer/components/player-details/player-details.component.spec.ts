import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';

import { PlayerDetailsComponent } from './player-details.component';

describe('PlayerDetailsComponent', () => {
  let component: PlayerDetailsComponent;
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
    steamId: '76561198000000000',
    tribeId: null,
    tribeName: null,
    tribeDocumentId: null,
  };

  const related: PlayerLookup = {
    ...player,
    id: 'related-doc',
    playerId: 2,
  };

  beforeEach(async () => {
    playersService = {
      getPlayer: jest.fn().mockReturnValue(of(player)),
      searchPlayersBySteamId: jest.fn().mockReturnValue(of([player, related])),
      searchPlayersForGame: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PlayerDetailsComponent],
      providers: [{ provide: PlayersService, useValue: playersService }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    component = TestBed.createComponent(PlayerDetailsComponent).componentInstance;
    component.game = 'atlas';
    component.playerId = of(player.id);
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

  it('uses the shared public card component for related characters', () => {
    const fixture = TestBed.createComponent(PlayerDetailsComponent);

    fixture.componentInstance.game = 'ark';
    fixture.componentInstance.playerId = of(player.id);
    fixture.detectChanges();

    const card: HTMLElement = fixture.nativeElement.querySelector('supremegaming-card.alternate-entities');

    expect(card).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });
});

