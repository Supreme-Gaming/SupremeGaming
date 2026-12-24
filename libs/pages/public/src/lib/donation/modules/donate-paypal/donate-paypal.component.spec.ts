import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { EnvironmentService } from '@supremegaming/common/ngx/core';
import { DonationService, PlayersService } from '@supremegaming/data-access';
import { ShopService } from '@supremegaming/ui';

import { DonatePaypalComponent } from './donate-paypal.component';

jest.mock('@paypal/paypal-js', () => ({
  loadScript: jest.fn().mockResolvedValue({
    Buttons: () => ({
      render: jest.fn(),
    }),
  }),
}));

describe('DonatePaypalComponent', () => {
  let component: DonatePaypalComponent;
  let fixture: ComponentFixture<DonatePaypalComponent>;
  let donationGames: jest.Mock;

  beforeEach(async () => {
    donationGames = jest.fn().mockReturnValue(
      of([{ game: 'atlas', connectorKey: 'atlas-donations' }])
    );

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, DonatePaypalComponent],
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
        { provide: PlayersService, useValue: { searchPlayers: jest.fn().mockReturnValue(of([])) } },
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

  it('keeps checkout copy on Helm cards without column chrome', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Help Keep the');
    expect(text).toContain('Lights On');
    expect(text).toContain('Donations are completely optional and voluntary');
    expect(text).toContain('Step 1');
    expect(text).toContain('Pick Your Game');
    expect(text).toContain('Small Point Pack');
    expect(text).toContain('Select Your Character');
    expect(text).toContain('Review & Checkout');
    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card, [data-slot="card"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
    expect(fixture.nativeElement.querySelector('.content-section')).toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });
});
