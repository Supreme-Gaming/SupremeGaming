import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { DonationService } from '@supremegaming/data-access';
import { ShopService } from '@supremegaming/ui';

import { DonatePaypalComponent } from './donate-paypal.component';

describe('DonatePaypalComponent', () => {
  let component: DonatePaypalComponent;
  let fixture: ComponentFixture<DonatePaypalComponent>;
  let donationGames: jest.Mock;

  beforeEach(async () => {
    donationGames = jest.fn().mockReturnValue(
      of([{ game: 'atlas', integrationKey: 'atlas-donations' }])
    );

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [DonatePaypalComponent],
      providers: [
        {
          provide: ShopService,
          useValue: {
            game: of(null),
            cart: of([]),
            recipient: of(null),
            saveGame: jest.fn(),
            updateCart: jest.fn(),
            saveRecipient: jest.fn(),
          },
        },
        { provide: DonationService, useValue: { donationGames } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(DonatePaypalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the donate wizard when donation games are live', () => {
    expect(fixture.nativeElement.querySelector('supremegaming-game-platform-selection')).toBeTruthy();
    expect(fixture.nativeElement.textContent).not.toContain('Donations are unavailable.');
  });

  it('shows unavailable copy and hides the wizard when no donation games are live', () => {
    donationGames.mockReturnValue(of([]));

    fixture = TestBed.createComponent(DonatePaypalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Donations are unavailable.');
    expect(fixture.nativeElement.querySelector('supremegaming-game-platform-selection')).toBeNull();
  });

  it('shows unavailable copy and hides the wizard when donationGames fails', () => {
    donationGames.mockReturnValue(throwError(() => new Error('donation games unavailable')));

    fixture = TestBed.createComponent(DonatePaypalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Donations are unavailable.');
    expect(fixture.nativeElement.querySelector('supremegaming-game-platform-selection')).toBeNull();
  });
});
