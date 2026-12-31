import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';

import { DonationPackageSelectionComponent } from './donation-package-selection.component';

describe('DonationPackageSelectionComponent', () => {
  let component: DonationPackageSelectionComponent;
  let fixture: ComponentFixture<DonationPackageSelectionComponent>;
  let styleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DonationPackageSelectionComponent],
    }).compileComponents();

    const compiled = compile(join(__dirname, 'donation-package-selection.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(DonationPackageSelectionComponent);
    component = fixture.componentInstance;
    component.cartItems = [];
    fixture.detectChanges();
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the shared public card component for donation packages', () => {
    const card: HTMLElement = fixture.nativeElement.querySelector('supremegaming-card.package-card');

    expect(card).not.toBeNull();
    expect(card.classList).toContain('hover');
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });

  it('uses the muted grey utility color for add and subtract controls', () => {
    const control: HTMLElement = fixture.nativeElement.querySelector('.package-card-control');

    expect(normalizeColor(getComputedStyle(control).color)).toBe('rgb(179, 179, 178)');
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
