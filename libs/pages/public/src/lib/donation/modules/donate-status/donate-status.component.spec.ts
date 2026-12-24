import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { IDonationStatus } from '@supremegaming/common/interfaces';
import { DonationService } from '@supremegaming/data-access';

import { DonateStatusComponent } from './donate-status.component';

describe('DonateStatusComponent', () => {
  let component: DonateStatusComponent;
  let fixture: ComponentFixture<DonateStatusComponent>;

  const camelCaseStatus: IDonationStatus = {
    added: 1,
    timeProcessed: 2,
    ppId: 'PAYPAL-123',
    clientId: 'client-1',
    total: '10.00',
    processed: 'true',
    game: 'ark',
    characterName: 'RexRider',
    playerGuid: '76561198000000000-ARK',
    tribeName: null,
    tribeGuid: null,
    map: null,
    summary: {
      transactionDate: '2026-12-01T15:04:05.000Z',
      transactionStatus: 'COMPLETED',
      payerName: 'Ada Lovelace',
      payerEmail: 'ada@example.com',
      totalAmount: '10.00',
      totalPoints: 1000,
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, DonateStatusComponent],
      providers: [
        { provide: DonationService, useValue: { donationStatus: jest.fn().mockReturnValue(of(camelCaseStatus)) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { params: { id: 'PAYPAL-123' } },
            params: of({ id: 'PAYPAL-123' }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DonateStatusComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps donation status copy on Helm cards without column chrome', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Donation Status');
    expect(text).toContain('thank you so much for your contribution');
    expect(text).toContain('Payment Details');
    expect(text).toContain('PAYPAL-123');
    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
    expect(fixture.nativeElement.querySelector('.content-section')).toBeNull();
  });
});
