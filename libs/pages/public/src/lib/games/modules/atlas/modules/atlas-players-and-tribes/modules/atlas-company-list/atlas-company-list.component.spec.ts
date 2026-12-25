import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { TribesService } from '@supremegaming/data-access';
import { TribeSearchListComponent } from '@supremegaming/ui';

import { AtlasCompanyListComponent } from './atlas-company-list.component';

describe('AtlasCompanyListComponent', () => {
  let component: AtlasCompanyListComponent;
  let fixture: ComponentFixture<AtlasCompanyListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, AtlasCompanyListComponent],
      providers: [{ provide: TribesService, useValue: { searchTribes: () => of([]) } }],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasCompanyListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Atlas company search placeholder and column labels', () => {
    const list = fixture.debugElement.query(By.directive(TribeSearchListComponent)).componentInstance;

    expect(list.placeholder).toBe('Type to search Atlas companys by name, company id, etc.');
    expect(list.columnLabels).toEqual(['Company', 'Members']);
    expect(list.columnsVisible).toEqual(['name', 'memberCount']);
  });
});
