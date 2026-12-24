import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { ServersService } from '@supremegaming/data-access';
import { OnlinePlayerListComponent } from '@supremegaming/ui';

import { AtlasOnlineListComponent } from './atlas-online-list.component';

describe('AtlasOnlineListComponent', () => {
  let component: AtlasOnlineListComponent;
  let fixture: ComponentFixture<AtlasOnlineListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, AtlasOnlineListComponent],
      providers: [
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
    fixture = TestBed.createComponent(AtlasOnlineListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Atlas online player column labels', () => {
    const list = fixture.debugElement.query(By.directive(OnlinePlayerListComponent)).componentInstance;

    expect(list.columnLabels).toEqual(['Pathfinder Name', 'Company', 'Grid']);
    expect(list.columnsVisible).toEqual(['characterName', 'tribeName', 'mapName']);
  });
});
