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

  it('renders Patreon and PayPal on Helm cards with the current destinations', () => {
    const text = fixture.nativeElement.textContent;
    const cards = fixture.nativeElement.querySelectorAll('[hlmCard], hlm-card');
    const links = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];
    const patreon = links.find((link) => link.textContent?.includes('Go to Patreon'));
    const paypal = links.find((link) => link.textContent?.includes('Donate with PayPal'));

    expect(text).toContain('Patreon');
    expect(text).toContain('PayPal');
    expect(text).toContain('Go to Patreon');
    expect(text).toContain('Donate with PayPal');
    expect(cards.length).toBe(2);
    expect(patreon?.getAttribute('href')).toBe('https://www.patreon.com/supremegaming');
    expect(patreon?.getAttribute('target')).toBe('_blank');
    expect(patreon?.hasAttribute('hlmBtn')).toBe(true);
    expect(paypal?.hasAttribute('hlmBtn')).toBe(true);
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
    expect(fixture.nativeElement.querySelector('a.button')).toBeNull();
  });
});
