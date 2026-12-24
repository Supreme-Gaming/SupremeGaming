import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { firstValueFrom, of, throwError } from 'rxjs';

import { IDonationStatus } from '@supremegaming/common/interfaces';
import { DonationService } from '@supremegaming/data-access';

import { DonationConfirmStatusComponent } from './donation-confirm-status.component';

describe('DonationConfirmStatusComponent', () => {
  let component: DonationConfirmStatusComponent;
  let fixture: ComponentFixture<DonationConfirmStatusComponent>;
  let donationStatus: jest.Mock;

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
    donationStatus = jest.fn().mockReturnValue(of(camelCaseStatus));

    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, DonationConfirmStatusComponent],
      providers: [
        { provide: DonationService, useValue: { donationStatus } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { params: { id: 'PAYPAL-123' } },
            params: of({ id: 'PAYPAL-123' }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DonationConfirmStatusComponent);
    component = fixture.componentInstance;
  });

  it('maps camelCase donation status fields', async () => {
    fixture.detectChanges();

    const summary = await firstValueFrom(component.summary);
    const playerId = await firstValueFrom(component.playerId);
    const paymentDate = await firstValueFrom(component.paymentDate);
    const disbursementStatus = await firstValueFrom(component.disbursementStatus);
    const receipt = fixture.nativeElement.textContent as string;

    expect(summary.ign).toBe(camelCaseStatus.characterName);
    expect(playerId).toBe(camelCaseStatus.playerGuid.split('-')[0]);
    expect(paymentDate).toEqual(new Date(camelCaseStatus.summary.transactionDate));
    expect(disbursementStatus).toBe(component.disbursementStates.SUCCESS);
    expect(donationStatus).toHaveBeenCalledWith('PAYPAL-123');
    expect(receipt).toContain(camelCaseStatus.ppId);
    expect(receipt).toContain(camelCaseStatus.summary.payerName);
    expect(receipt).toContain(camelCaseStatus.characterName);
    expect(receipt).toContain('$10.00');
    expect(receipt).toContain('1,000');
  });

  it('keeps status copy on Helm cards', () => {
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('thank you so much for your contribution');
    expect(text).toContain('Payment Details');
    expect(text).toContain('Payment Status');
    expect(text).toContain('Transaction ID');
    expect(text).toContain('Received');
    expect(text).toContain('Processing');
    expect(text).toContain('Disbursed');
    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.column6')).toBeNull();
    expect(fixture.nativeElement.querySelector('.inform-context')).toBeNull();
  });

  it('shows a Helm alert when the donation order cannot be retrieved', () => {
    donationStatus.mockReturnValue(throwError(() => new Error('status unavailable')));

    fixture = TestBed.createComponent(DonationConfirmStatusComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Oh noes, something went wrong!');
    expect(text).toContain('PAYPAL-123');
    expect(fixture.nativeElement.querySelector('hlm-alert, [hlmAlert], [data-slot="alert"]')).toBeTruthy();
  });
});
