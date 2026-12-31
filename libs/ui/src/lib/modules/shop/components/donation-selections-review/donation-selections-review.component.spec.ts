import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { EnvironmentService } from '@supremegaming/common/ngx/core';

import { DonationSelectionsReviewComponent } from './donation-selections-review.component';

describe('DonationSelectionsReviewComponent', () => {
  let component: DonationSelectionsReviewComponent;
  let fixture: ComponentFixture<DonationSelectionsReviewComponent>;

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
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the shared public card component for the review table', () => {
    fixture.componentInstance.cart = [
      {
        sku: 1,
        name: 'Small Point Pack',
        productImgPath: 'assets/images/products/pack1.svg',
        price: 2.5,
        points: 300,
        count: 1,
      },
    ];
    fixture.detectChanges();

    const card: HTMLElement = fixture.nativeElement.querySelector('supremegaming-card.table-container');

    expect(card).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });
});

