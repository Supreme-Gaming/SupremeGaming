import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { DonateComponent } from './donate.component';

describe('DonateComponent', () => {
  let component: DonateComponent;
  let fixture: ComponentFixture<DonateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, DonateComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DonateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders donation methods on Helm cards and keeps the donate copy', () => {
    const text = fixture.nativeElement.textContent;
    const cards = fixture.nativeElement.querySelectorAll('[hlmCard], hlm-card');
    const links = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];
    const patreon = links.find((link) => link.textContent?.includes('Go to Patreon'));
    const paypal = links.find((link) => link.textContent?.includes('Donate with PayPal'));
    const perks = links.find((link) => link.textContent?.includes('Find out more about perks and rewards'));

    expect(text).toContain('Why Donate?');
    expect(text).toContain('Go to Patreon');
    expect(text).toContain('Donate with PayPal');
    expect(cards.length).toBeGreaterThanOrEqual(2);
    expect(patreon?.getAttribute('href')).toBe('https://www.patreon.com/supremegaming');
    expect(patreon?.hasAttribute('hlmBtn')).toBe(true);
    expect(paypal?.hasAttribute('hlmBtn')).toBe(true);
    expect(perks?.hasAttribute('hlmBtn')).toBe(true);
    expect(fixture.nativeElement.querySelector('.container12')).toBeNull();
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
    expect(fixture.nativeElement.querySelector('a.button')).toBeNull();
  });
});
