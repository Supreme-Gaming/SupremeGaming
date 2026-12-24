import { Clipboard } from '@angular/cdk/clipboard';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';

import { EnvironmentService } from '@supremegaming/common/ngx/core';
import { ShopRewards } from '@supremegaming/common/interfaces';
import { RewardsService } from '@supremegaming/data-access';

import { RewardsListComponent } from './rewards-list.component';

describe('RewardsListComponent', () => {
  let component: RewardsListComponent;
  let fixture: ComponentFixture<RewardsListComponent>;

  const rewards: ShopRewards = {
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
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RewardsListComponent],
      providers: [
        {
          provide: EnvironmentService,
          useValue: {
            value: () => ({
              ark: {
                rewardsProductImagesUrl: 'https://static.supremegaming.gg/images/ark/products',
              },
              atlas: {
                rewardsProductImagesUrl: 'https://static.supremegaming.gg/images/atlas/products',
              },
            }),
          },
        },
        {
          provide: RewardsService,
          useValue: {
            getRewardsForGame: () => of(rewards),
          },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RewardsListComponent);
    component = fixture.componentInstance;
    component.game = 'ark';
  });

  it('should create', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('keeps the reward search placeholder on a Helm input', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]') as HTMLInputElement;

    expect(input).not.toBeNull();
    expect(input.getAttribute('placeholder')).toBe('Type to search for items or kits');
    expect(fixture.nativeElement.querySelector('.search-container')).toBeNull();
  });

  it('renders items and kits on Helm cards with prices, images, commands, and copy buttons', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    const images = Array.from(fixture.nativeElement.querySelectorAll('img')) as HTMLImageElement[];
    const copies = fixture.nativeElement.querySelectorAll('supremegaming-copy');

    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(text).toContain('Items');
    expect(text).toContain('Kits');
    expect(text).toContain('Spyglass');
    expect(text).toContain('A handy spyglass.');
    expect(text).toContain('25 Points');
    expect(text).toContain('/buy spyglass 1');
    expect(text).toContain('Starter Kit');
    expect(text).toContain('A starter kit.');
    expect(text).toContain('50 Points');
    expect(text).toContain('/buykit starter 1');
    expect(images.some((image) => image.src.includes('spyglass.png'))).toBe(true);
    expect(images.some((image) => image.src.includes('starter.png'))).toBe(true);
    expect(copies.length).toBe(2);
    expect(fixture.nativeElement.querySelector('button[hlmBtn], [data-slot="button"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.products-list')).toBeNull();
    expect(fixture.nativeElement.querySelector('.product')).toBeNull();
  }));

  it('copies the buy and buykit commands when the Helm copy button is activated', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    const clipboard = TestBed.inject(Clipboard);
    const copySpy = jest.spyOn(clipboard, 'copy').mockReturnValue(true);
    const copyButtons = Array.from(
      fixture.nativeElement.querySelectorAll('button[title="Copy to clipboard"]')
    ) as HTMLButtonElement[];

    expect(copyButtons.length).toBe(2);

    copyButtons[0].click();
    copyButtons[1].click();

    expect(copySpy).toHaveBeenCalledWith('/buy spyglass 1');
    expect(copySpy).toHaveBeenCalledWith('/buykit starter 1');
  }));

  it('keeps reward search filtering items and kits', fakeAsync(() => {
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;

    input.value = 'spyglass';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    tick(500);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Spyglass');
    expect(text).not.toContain('Starter Kit');
    expect(text).toContain('No kit results for search input.');
  }));
});
