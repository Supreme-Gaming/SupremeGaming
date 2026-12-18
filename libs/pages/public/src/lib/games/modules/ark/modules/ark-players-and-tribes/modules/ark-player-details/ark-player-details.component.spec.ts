import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { ArkPlayerDetailsComponent } from './ark-player-details.component';

describe('ArkPlayerDetailsComponent', () => {
  let component: ArkPlayerDetailsComponent;
  let fixture: ComponentFixture<ArkPlayerDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ArkPlayerDetailsComponent],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: {} }, parent: null, params: of({ id: '1' }) } }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkPlayerDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
