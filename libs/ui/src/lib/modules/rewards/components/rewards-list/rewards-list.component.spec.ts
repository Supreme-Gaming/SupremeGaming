import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { compile } from 'sass';

import { EnvironmentService } from '@supremegaming/common/ngx/core';
import { RewardsService } from '@supremegaming/data-access';

import { RewardsListComponent } from './rewards-list.component';

describe('RewardsListComponent', () => {
  let component: RewardsListComponent;
  let fixture: ComponentFixture<RewardsListComponent>;
  let styleElement: HTMLStyleElement;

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

    const compiled = compile(join(__dirname, 'rewards-list.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(RewardsListComponent);
    component = fixture.componentInstance;
    component.game = 'ark';
    fixture.detectChanges();
  });

  afterEach(() => {
    styleElement.remove();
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

  it('uses brand body text for the copy command and muted grey for the description', async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    fixture.detectChanges();

    const description: HTMLElement = fixture.nativeElement.querySelector('.product-description');
    const buyCode: HTMLElement = fixture.nativeElement.querySelector('.product-buy-code');

    expect(normalizeColor(getComputedStyle(description).color)).toBe('rgb(179, 179, 178)');
    expect(normalizeColor(getComputedStyle(buyCode).color)).toBe('rgb(213, 215, 228)');
  });
});

function normalizeColor(value: string): string {
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);

    return `rgb(${red}, ${green}, ${blue})`;
  }

  return value;
}
