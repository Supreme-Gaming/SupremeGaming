import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { PlayersService } from '@supremegaming/data-access';
import { PlayerSearchListComponent } from '@supremegaming/ui';

import { ArkPlayersListComponent } from './ark-players-list.component';

describe('ArkPlayersListComponent', () => {
  let component: ArkPlayersListComponent;
  let fixture: ComponentFixture<ArkPlayersListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ArkPlayersListComponent],
      providers: [{ provide: PlayersService, useValue: { searchPlayers: () => of([]) } }],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkPlayersListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Ark survivor search placeholder and column labels', () => {
    const list = fixture.debugElement.query(By.directive(PlayerSearchListComponent)).componentInstance;

    expect(list.placeholder).toBe(
      'Type to search Ark players by character name, steam name, steam id, player id, etc.'
    );
    expect(list.columnLabels).toEqual(['Survivor Name', 'Level', 'Tribe Name', 'Map', 'Last Online']);
    expect(list.columnsVisible).toEqual(['characterName', 'level', 'tribeName', 'mapName', 'fileUpdated']);
  });
});
