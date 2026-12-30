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

  it('uses the redesigned public card surface', () => {
    const card: HTMLElement = fixture.nativeElement.querySelector('.donation-method');
    const title: HTMLElement = card.querySelector('h3');
    const styles = getComputedStyle(card);
    const titleStyles = getComputedStyle(title);

    expect(card.classList).not.toContain('wire-container');
    expect(normalizeColor(styles.backgroundColor)).toBe('rgb(26, 26, 26)');
    expect(styles.borderRadius).toBe('16px');
    expect(['none', '']).toContain(titleStyles.textDecorationLine);
    expect(titleStyles.fontFamily).toContain('Roboto Flex');
  });

  it('does not add a second stack below the sub-header', () => {
    const container: HTMLElement = fixture.nativeElement.querySelector('.donation-method-container');

    expect(['0px', '']).toContain(getComputedStyle(container).marginTop);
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
