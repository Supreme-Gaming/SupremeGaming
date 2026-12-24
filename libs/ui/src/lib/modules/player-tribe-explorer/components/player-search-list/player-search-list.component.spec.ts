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
    }).compileComponents();

    fixture = TestBed.createComponent(PlayerSearchListComponent);
    component = fixture.componentInstance;
    component.game = 'atlas';
    component.placeholder = 'Type to search Atlas players by pathfinder name, steam name, steam id, player id, etc.';
    component.columnsVisible = ['characterName', 'tribeName', 'mapName', 'fileUpdated'];
    component.columnLabels = ['Pathfinder Name', 'Company', 'Grid', 'Last Online'];
  });

  it('searches atlas players with the v2 page API', () => {
    component.getPage('Ada', 25).subscribe();

    expect(playersService.searchPlayers).toHaveBeenCalledWith('atlas', 'Ada', 25);
    expect(playersService.searchPlayersForGame).not.toHaveBeenCalled();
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

  it('renders a Helm search input and keeps the current placeholder', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]') as HTMLInputElement;

    expect(input).not.toBeNull();
    expect(input.getAttribute('placeholder')).toBe(
      'Type to search Atlas players by pathfinder name, steam name, steam id, player id, etc.'
    );
    expect(fixture.nativeElement.querySelector('.search-container')).toBeNull();
  });

  it('renders search results in a Helm table and keeps the current column labels', () => {
    playersService.searchPlayers.mockReturnValue(of([player('p1')]));
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(text).toContain('Pathfinder Name');
    expect(text).toContain('Company');
    expect(text).toContain('Grid');
    expect(text).toContain('Last Online');
  });
});
