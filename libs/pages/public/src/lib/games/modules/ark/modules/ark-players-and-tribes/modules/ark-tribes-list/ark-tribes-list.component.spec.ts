import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { ArkTribesListComponent } from './ark-tribes-list.component';

describe('ArkTribesListComponent', () => {
  let component: ArkTribesListComponent;
  let fixture: ComponentFixture<ArkTribesListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ArkTribesListComponent],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: { game: 'ark-evolved' } }, parent: null } }],
      schemas: [NO_ERRORS_SCHEMA],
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
});
