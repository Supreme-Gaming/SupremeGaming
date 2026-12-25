import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { PlayersService } from '@supremegaming/data-access';
import { PlayerDetailsComponent } from '@supremegaming/ui';

import { AtlasPlayerDetailsComponent } from './atlas-player-details.component';

describe('AtlasPlayerDetailsComponent', () => {
  let component: AtlasPlayerDetailsComponent;
  let fixture: ComponentFixture<AtlasPlayerDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, AtlasPlayerDetailsComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} }, parent: null, params: of({ id: '1' }) } },
        {
          provide: PlayersService,
          useValue: {
            getPlayer: () => of(null),
            searchPlayersBySteamId: () => of([]),
          },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasPlayerDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Atlas pathfinder detail column labels', () => {
    const details = fixture.debugElement.query(By.directive(PlayerDetailsComponent)).componentInstance;

    expect(details.columnLabels).toEqual(['Pathfinder Name', 'Grid', 'Last Online']);
    expect(details.columnsVisible).toEqual(['characterName', 'mapName', 'fileUpdated']);
  });
});
