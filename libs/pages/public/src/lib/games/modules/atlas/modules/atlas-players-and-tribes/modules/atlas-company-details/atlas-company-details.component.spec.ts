import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { TribesService } from '@supremegaming/data-access';
import { TribeDetailsComponent } from '@supremegaming/ui';

import { AtlasCompanyDetailsComponent } from './atlas-company-details.component';

describe('AtlasCompanyDetailsComponent', () => {
  let component: AtlasCompanyDetailsComponent;
  let fixture: ComponentFixture<AtlasCompanyDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, AtlasCompanyDetailsComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} }, parent: null, params: of({ id: '1' }) } },
        { provide: TribesService, useValue: { getTribe: () => of(null) } },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasCompanyDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Atlas company member column labels', () => {
    const details = fixture.debugElement.query(By.directive(TribeDetailsComponent)).componentInstance;

    expect(details.columnLabels).toEqual(['Pathfinder Name', 'Grid', 'Last Online']);
    expect(details.columnsVisible).toEqual(['characterName', 'mapName', 'fileUpdated']);
  });
});
