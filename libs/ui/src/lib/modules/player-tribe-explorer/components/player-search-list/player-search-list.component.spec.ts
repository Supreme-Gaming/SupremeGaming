import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { PlayersService } from '@supremegaming/data-access';

import { SEARCH_PAGE_LIMIT } from '../abstract-search-list/abstract-search-list.component';
import { PlayerSearchListComponent } from './player-search-list.component';

describe('PlayerSearchListComponent', () => {
  let component: PlayerSearchListComponent;
  let fixture: ComponentFixture<PlayerSearchListComponent>;
  let playersService: {
    searchPlayers: jest.Mock;
    searchPlayersForGame: jest.Mock;
  };

  const player = (id: string): PlayerLookup => ({
    id,
    serverId: 'server',
    game: 'atlas',
    playerId: 1,
    tribeId: null,
    tribeName: null,
    tribeDocumentId: null,
  });

  beforeEach(async () => {
    playersService = {
      searchPlayers: jest.fn().mockReturnValue(of([])),
      searchPlayersForGame: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterTestingModule, PlayerSearchListComponent],
      providers: [{ provide: PlayersService, useValue: playersService }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(PlayerSearchListComponent);
    component = fixture.componentInstance;
    component.game = 'atlas';
  });

  it('searches atlas players with the v2 page API', () => {
    component.getPage('Ada', 25).subscribe();

    expect(playersService.searchPlayers).toHaveBeenCalledWith('atlas', 'Ada', 25);
    expect(playersService.searchPlayersForGame).not.toHaveBeenCalled();
  });

  it('uses the shared public card component for search results', () => {
    playersService.searchPlayers.mockReturnValue(of([player('p1')]));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('supremegaming-card')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });

  it('pages atlas players when the search term is empty', () => {
    fixture.detectChanges();

    expect(playersService.searchPlayers).toHaveBeenCalledWith('atlas', '', 0);
    expect(playersService.searchPlayersForGame).not.toHaveBeenCalled();
    expect(component.showEmpty).toBe(true);
  });

  it('loads the next atlas page after a full result page', () => {
    const firstPage = Array.from({ length: SEARCH_PAGE_LIMIT }, (_, index) => player(`p${index}`));

    playersService.searchPlayers.mockReturnValueOnce(of(firstPage)).mockReturnValueOnce(of([player('next')]));

    fixture.detectChanges();
    component.loadMore();

    expect(playersService.searchPlayers).toHaveBeenNthCalledWith(1, 'atlas', '', 0);
    expect(playersService.searchPlayers).toHaveBeenNthCalledWith(2, 'atlas', '', SEARCH_PAGE_LIMIT);
    expect(component.rows).toHaveLength(SEARCH_PAGE_LIMIT + 1);
  });

  it('renders the shared search input', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('supremegaming-input input') as HTMLInputElement;

    expect(input).not.toBeNull();
    expect(fixture.nativeElement.querySelector('form > div.search-container > input')).toBeNull();
  });

  it('renders the search label', () => {
    component.label = 'Search Ark players by character name, steam name, steam id, player id, etc.';
    component.placeholder = 'Search Ark players by character name, steam name, steam id, player id, etc.';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('legend').textContent).toContain(
      'Search Ark players by character name, steam name, steam id, player id, etc.'
    );
    expect(fixture.nativeElement.querySelector('input').hasAttribute('placeholder')).toBe(false);
  });
});
