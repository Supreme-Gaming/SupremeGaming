import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { TribesService } from '@supremegaming/data-access';
import { TribeDetailsComponent } from '@supremegaming/ui';

import { ArkTribeDetailsComponent } from './ark-tribe-details.component';

describe('ArkTribeDetailsComponent', () => {
  let component: ArkTribeDetailsComponent;
  let fixture: ComponentFixture<ArkTribeDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ArkTribeDetailsComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} }, parent: null, params: of({ id: '1' }) } },
        { provide: TribesService, useValue: { getTribe: () => of(null) } },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkTribeDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Ark tribe member column labels', () => {
    const details = fixture.debugElement.query(By.directive(TribeDetailsComponent)).componentInstance;

    expect(details.columnLabels).toEqual(['Name', 'Level', 'Last Online']);
    expect(details.columnsVisible).toEqual(['characterName', 'level', 'fileUpdated']);
  });
});
