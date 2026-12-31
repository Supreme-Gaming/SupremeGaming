import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { compile } from 'sass';

import { DonationMethodSelectionComponent } from './donation-method-selection.component';

describe('DonationMethodSelectionComponent', () => {
  let component: DonationMethodSelectionComponent;
  let fixture: ComponentFixture<DonationMethodSelectionComponent>;
  let styleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, DonationMethodSelectionComponent],
    }).compileComponents();

    const compiled = compile(join(__dirname, 'donation-method-selection.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);
  });

  afterEach(() => {
    styleElement.remove();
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
    const title: HTMLElement = cards[0].querySelector('h3');
    const titleStyles = getComputedStyle(title);

    expect(cards.length).toBe(2);
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
    expect(['none', '']).toContain(titleStyles.textDecorationLine);
    expect(titleStyles.fontFamily).toContain('Roboto Flex');
  });

  it('does not add a second stack below the sub-header', () => {
    const container: HTMLElement = fixture.nativeElement.querySelector('.donation-method-container');

    expect(['0px', '']).toContain(getComputedStyle(container).marginTop);
  });

  it('uses muted grey body text for the method description', () => {
    const description: HTMLElement = fixture.nativeElement.querySelector('.method-description');

    expect(normalizeColor(getComputedStyle(description).color)).toBe('rgb(179, 179, 178)');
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

