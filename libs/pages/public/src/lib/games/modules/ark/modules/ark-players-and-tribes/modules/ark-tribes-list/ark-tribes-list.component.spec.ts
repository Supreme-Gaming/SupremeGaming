import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { TribesService } from '@supremegaming/data-access';
import { TribeSearchListComponent } from '@supremegaming/ui';

import { ArkTribesListComponent } from './ark-tribes-list.component';

describe('ArkTribesListComponent', () => {
  let component: ArkTribesListComponent;
  let fixture: ComponentFixture<ArkTribesListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ArkTribesListComponent],
      providers: [{ provide: TribesService, useValue: { searchTribes: () => of([]) } }],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkTribesListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Ark tribe search placeholder and column labels', () => {
    const list = fixture.debugElement.query(By.directive(TribeSearchListComponent)).componentInstance;

    expect(list.placeholder).toBe('Type to search Ark tribes by name, tribe id, etc.');
    expect(list.columnLabels).toEqual(['Tribe Name', 'Members', 'Map']);
    expect(list.columnsVisible).toEqual(['name', 'memberCount', 'mapName']);
  });
});
