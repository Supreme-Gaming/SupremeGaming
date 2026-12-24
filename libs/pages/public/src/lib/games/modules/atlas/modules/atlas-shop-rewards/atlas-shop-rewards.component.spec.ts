import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';

import { EnvironmentService } from '@supremegaming/common/ngx/core';
import { RewardsService } from '@supremegaming/data-access';

import { AtlasShopRewardsComponent } from './atlas-shop-rewards.component';

describe('AtlasShopRewardsComponent', () => {
  let component: AtlasShopRewardsComponent;
  let fixture: ComponentFixture<AtlasShopRewardsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AtlasShopRewardsComponent],
      providers: [
        {
          provide: EnvironmentService,
          useValue: {
            value: () => ({
              atlas: {
                rewardsProductImagesUrl: 'https://static.supremegaming.gg/images/atlas/products',
              },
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
                    SpawnCode: 'spyglass',
                    Price: 25,
                    Description: 'A handy spyglass.',
                    WebCategory: 'Tools',
                    WebName: 'Spyglass',
                    WebDefaultAmount: 1,
                    WebImgUrl: 'spyglass.png',
                    Type: 'item',
                    Items: [],
                  },
                ],
                Kits: [
                  {
                    SpawnCode: 'starter',
                    Price: 50,
                    Description: 'A starter kit.',
                    WebCategory: 'Kits',
                    WebName: 'Starter Kit',
                    WebDefaultAmount: 1,
                    WebImgUrl: 'starter.png',
                    DefaultAmount: 1,
                    Items: [],
                  },
                ],
              }),
          },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasShopRewardsComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('keeps Atlas reward search and renders products on Helm cards', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    const input = fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]') as HTMLInputElement;

    expect(text).toContain('Atlas Shop Rewards');
    expect(input.getAttribute('placeholder')).toBe('Type to search for items or kits');
    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(text).toContain('Items');
    expect(text).toContain('Kits');
    expect(text).toContain('Spyglass');
    expect(text).toContain('/buy spyglass 1');
    expect(text).toContain('/buykit starter 1');
    expect(fixture.nativeElement.querySelector('supremegaming-copy')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.trailer-2')).toBeNull();
  }));
});
