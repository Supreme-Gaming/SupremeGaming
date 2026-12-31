import { join } from 'path';

import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { compile } from 'sass';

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

  it('uses brand body text for steam and player id metadata', () => {
    const compiled = compile(join(__dirname, 'player-details.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    const styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    const fixture = TestBed.createComponent(PlayerDetailsComponent);
    fixture.componentInstance.game = 'ark';
    fixture.componentInstance.playerId = of(player.id);
    fixture.detectChanges();

    const metadata: HTMLElement = fixture.nativeElement.querySelector('.player-attribute-metadata');

    expect(normalizeColor(getComputedStyle(metadata).color)).toBe('rgb(213, 215, 228)');
    styleElement.remove();
  });
});

function normalizeColor(value: string): string {
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);

    return `rgb(${red}, ${green}, ${blue})`;
  }

  return value;
}

