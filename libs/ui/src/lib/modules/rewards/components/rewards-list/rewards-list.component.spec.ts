import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { EnvironmentService } from '@supremegaming/common/ngx/core';
import { RewardsService } from '@supremegaming/data-access';

import { RewardsListComponent } from './rewards-list.component';

describe('RewardsListComponent', () => {
  let component: RewardsListComponent;
  let fixture: ComponentFixture<RewardsListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RewardsListComponent],
      providers: [
        {
          provide: EnvironmentService,
          useValue: {
            value: () => ({
              ark: { rewardsProductImagesUrl: 'https://images.example' },
            }),
          },
        },
        {
          provide: RewardsService,
          useValue: {
            getRewardsForGame: () =>
              of({
                ShopItems: [
                  {
                    WebName: 'Metal Pick',
                    Description: 'A pick',
                    WebImgUrl: 'pick.png',
                    Price: 10,
                    SpawnCode: 'pick',
                  },
                ],
                Kits: [],
              }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RewardsListComponent);
    component = fixture.componentInstance;
    component.game = 'ark';
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the shared public card component for shop rewards', async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    fixture.detectChanges();

    const card: HTMLElement = fixture.nativeElement.querySelector('supremegaming-card.product');

    expect(fixture.nativeElement.textContent).toContain('Metal Pick');
    expect(card).not.toBeNull();
    expect(card.classList.contains('hover')).toBe(true);
    expect(fixture.nativeElement.querySelector('.product.wire-container')).toBeNull();
  });
});
