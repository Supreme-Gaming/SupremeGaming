import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { DonationMethodSelectionComponent } from './donation-method-selection.component';

describe('DonationMethodSelectionComponent', () => {
  let component: DonationMethodSelectionComponent;
  let fixture: ComponentFixture<DonationMethodSelectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, DonationMethodSelectionComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DonationMethodSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the shared button for the Patreon and PayPal calls to action', () => {
    const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('supremegaming-button'));
    const patreon = buttons.find((button) => button.textContent?.includes('Go to Patreon'));
    const paypal = buttons.find((button) => button.textContent?.includes('Donate with PayPal'));

    expect(fixture.nativeElement.querySelector('a.button')).toBeNull();
    expect(patreon).toBeDefined();
    expect(paypal).toBeDefined();
    expect(patreon?.querySelector('a')?.getAttribute('href')).toBe('https://www.patreon.com/supremegaming');
    expect(patreon?.querySelector('a')?.getAttribute('target')).toBe('_blank');
    expect(paypal?.querySelector('a')?.getAttribute('href')).toBe('/one-time');
  });

  it('uses the shared public card component', () => {
    const cards: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('supremegaming-card.donation-method');

    expect(cards.length).toBe(2);
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });
});
