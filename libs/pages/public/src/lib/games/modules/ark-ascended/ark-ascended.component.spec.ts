import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ArkAscendedComponent } from './ark-ascended.component';

describe('ArkAscendedComponent', () => {
  let component: ArkAscendedComponent;
  let fixture: ComponentFixture<ArkAscendedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ArkAscendedComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkAscendedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
