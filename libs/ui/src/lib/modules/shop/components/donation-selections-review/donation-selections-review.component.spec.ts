import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { ICartItem } from '../../interfaces/shop.interfaces';

import { DonationSelectionsReviewComponent } from './donation-selections-review.component';

jest.mock('@paypal/paypal-js', () => ({
  loadScript: jest.fn().mockResolvedValue({
    Buttons: () => ({
      render: jest.fn(),
    }),
  }),
}));

describe('DonationSelectionsReviewComponent', () => {
  let component: DonationSelectionsReviewComponent;
  let fixture: ComponentFixture<DonationSelectionsReviewComponent>;

  const cart: ICartItem[] = [
    {
      sku: 1,
      name: 'Small Point Pack',
      productImgPath: 'assets/images/products/pack1.svg',
      price: 2.5,
      points: 300,
      count: 2,
    },
  ];

  const recipient: PlayerLookup = {
    id: 'player-1',
    game: 'atlas',
    playerId: 1,
    characterName: 'Ada',
    tribeId: 1,
    tribeName: 'Explorers',
    tribeDocumentId: 'tribe-1',
    mapName: 'Island',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, DonationSelectionsReviewComponent],
      providers: [
        {
          provide: EnvironmentService,
          useValue: {
            value: (key?: string) => {
              if (key === 'paypalClientId') {
                return 'test-paypal-client';
              }

              if (key === 'production') {
                return false;
              }

              return null;
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DonationSelectionsReviewComponent);
    component = fixture.componentInstance;
    component.cart = [];
    component.recipient = recipient;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps review copy and the PayPal button mount when the cart is empty', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Step 4');
    expect(text).toContain('Review & Checkout');
    expect(text).toContain('There is nothing to review yet. Please ensure you have completed the above steps.');
    expect(text).toContain('Donations made through supremegaming.gg for Supreme Gaming are optional and final.');
    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-paypal-mount]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
    expect(fixture.nativeElement.querySelector('.inform-context')).toBeNull();
  });

  it('renders cart items in a Helm table with quantity, description, and price', () => {
    component.cart = cart;
    component.ngOnChanges({
      cart: {
        currentValue: cart,
        previousValue: [],
        firstChange: false,
        isFirstChange: () => false,
      },
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Please review your selections and agreement terms before checkout out with PayPal.');
    expect(text).toContain('Quantity');
    expect(text).toContain('Item Description');
    expect(text).toContain('Price (USD)');
    expect(text).toContain('Small Point Pack');
    expect(text).toContain('2');
    expect(text).toContain('600');
    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });
});
