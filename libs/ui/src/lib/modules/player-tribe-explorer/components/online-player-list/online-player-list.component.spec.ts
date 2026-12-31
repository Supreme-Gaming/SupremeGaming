import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ServersService } from '@supremegaming/data-access';

import { OnlinePlayerListComponent } from './online-player-list.component';

describe('OnlinePlayerListComponent', () => {
  let component: OnlinePlayerListComponent;
  let fixture: ComponentFixture<OnlinePlayerListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OnlinePlayerListComponent],
      providers: [
        {
          provide: ServersService,
          useValue: {
            getOnlinePlayers: () => of([]),
          },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(OnlinePlayerListComponent);
    component = fixture.componentInstance;
    component.servers = [];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
