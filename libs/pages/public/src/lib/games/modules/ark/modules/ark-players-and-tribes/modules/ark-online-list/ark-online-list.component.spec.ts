import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { ServersService } from '@supremegaming/data-access';

import { ArkOnlineListComponent } from './ark-online-list.component';

describe('ArkOnlineListComponent', () => {
  let component: ArkOnlineListComponent;
  let fixture: ComponentFixture<ArkOnlineListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ArkOnlineListComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: { game: 'ark-evolved' } }, parent: null } },
        { provide: ServersService, useValue: { getServers: () => of([]) } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ArkOnlineListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
