import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { ServersService } from '@supremegaming/data-access';
import { OnlinePlayerListComponent } from '@supremegaming/ui';

import { ArkOnlineListComponent } from './ark-online-list.component';

describe('ArkOnlineListComponent', () => {
  let component: ArkOnlineListComponent;
  let fixture: ComponentFixture<ArkOnlineListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ArkOnlineListComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: { game: 'ark-evolved' } }, parent: null } },
        {
          provide: ServersService,
          useValue: {
            getServers: () => of([]),
            getOnlinePlayers: () => of([]),
          },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkOnlineListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Ark online player column labels', () => {
    const list = fixture.debugElement.query(By.directive(OnlinePlayerListComponent)).componentInstance;

    expect(list.columnLabels).toEqual(['Survivor Name', 'Level', 'Tribe Name', 'Map']);
    expect(list.columnsVisible).toEqual(['characterName', 'level', 'tribeName', 'mapName']);
  });
});
