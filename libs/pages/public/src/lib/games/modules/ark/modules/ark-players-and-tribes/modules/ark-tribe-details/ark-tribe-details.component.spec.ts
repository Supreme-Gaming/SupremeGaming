import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { ArkTribeDetailsComponent } from './ark-tribe-details.component';

describe('ArkTribeDetailsComponent', () => {
  let component: ArkTribeDetailsComponent;
  let fixture: ComponentFixture<ArkTribeDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ArkTribeDetailsComponent],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: {} }, parent: null, params: of({ id: '1' }) } }],
      schemas: [NO_ERRORS_SCHEMA],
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
});
