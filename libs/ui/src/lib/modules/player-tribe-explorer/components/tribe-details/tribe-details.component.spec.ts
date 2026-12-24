import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { PlayerLookup, TribeLookup } from '@supremegaming/common/interfaces';
import { TribesService } from '@supremegaming/data-access';

import { TribeDetailsComponent } from './tribe-details.component';

describe('TribeDetailsComponent', () => {
  let component: TribeDetailsComponent;
  let fixture: ComponentFixture<TribeDetailsComponent>;
  let tribesService: {
    getTribe: jest.Mock;
    searchTribesForGame: jest.Mock;
  };

  const member: PlayerLookup = {
    id: 'player-doc',
    serverId: 'server',
    game: 'atlas',
    playerId: 1,
    characterName: 'Ada',
    tribeId: 9,
    tribeName: 'Company',
    tribeDocumentId: 'company-doc',
    mapName: 'A1',
    fileUpdated: '2026-12-24T12:00:00.000Z',
  };

  const tribe: TribeLookup = {
    id: 'company-doc',
    serverId: 'server',
    game: 'atlas',
    tribeId: 9,
    name: 'Company',
    ownerId: 1,
    members: [member],
  };

  beforeEach(async () => {
    tribesService = {
      getTribe: jest.fn().mockReturnValue(of(tribe)),
      searchTribesForGame: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, TribeDetailsComponent],
      providers: [{ provide: TribesService, useValue: tribesService }],
    }).compileComponents();

    fixture = TestBed.createComponent(TribeDetailsComponent);
    component = fixture.componentInstance;
    component.game = 'atlas';
    component.tribeId = of(tribe.id);
    component.columnsVisible = ['characterName', 'mapName', 'fileUpdated'];
    component.columnLabels = ['Pathfinder Name', 'Grid', 'Last Online'];
    component.playerDetailsRoute = '../../pathfinders';
  });

  it('loads an atlas company by document id', () => {
    let loaded: TribeLookup | null = null;

    component.ngOnInit();
    component.tribe.subscribe((value) => {
      loaded = value;
    });

    expect(tribesService.getTribe).toHaveBeenCalledWith(tribe.id);
    expect(tribesService.searchTribesForGame).not.toHaveBeenCalled();
    expect(loaded).toEqual(tribe);
  });

  it('renders company members in a Helm table and keeps the current column labels', () => {
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Company');
    expect(text).toContain('Company Members');
    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
    expect(text).toContain('Pathfinder Name');
    expect(text).toContain('Grid');
    expect(text).toContain('Last Online');
    expect(text).toContain('Ada');
  });
});
