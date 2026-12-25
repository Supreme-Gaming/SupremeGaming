import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { PlayersService } from '@supremegaming/data-access';
import { PlayerSearchListComponent } from '@supremegaming/ui';

import { AtlasPlayerListComponent } from './atlas-player-list.component';

describe('AtlasPlayerListComponent', () => {
  let component: AtlasPlayerListComponent;
  let fixture: ComponentFixture<AtlasPlayerListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, AtlasPlayerListComponent],
      providers: [{ provide: PlayersService, useValue: { searchPlayers: () => of([]) } }],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasPlayerListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Atlas pathfinder search placeholder and column labels', () => {
    const list = fixture.debugElement.query(By.directive(PlayerSearchListComponent)).componentInstance;

    expect(list.placeholder).toBe(
      'Type to search Atlas players by pathfinder name, steam name, steam id, player id, etc.'
    );
    expect(list.columnLabels).toEqual(['Pathfinder Name', 'Company', 'Grid', 'Last Online']);
    expect(list.columnsVisible).toEqual(['characterName', 'tribeName', 'mapName', 'fileUpdated']);
  });
});
