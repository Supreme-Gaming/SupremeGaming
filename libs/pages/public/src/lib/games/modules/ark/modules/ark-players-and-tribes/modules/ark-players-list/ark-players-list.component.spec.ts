import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { ArkPlayersListComponent } from './ark-players-list.component';

describe('ArkPlayersListComponent', () => {
  let component: ArkPlayersListComponent;
  let fixture: ComponentFixture<ArkPlayersListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ArkPlayersListComponent],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: { game: 'ark-evolved' } }, parent: null } }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkPlayersListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
