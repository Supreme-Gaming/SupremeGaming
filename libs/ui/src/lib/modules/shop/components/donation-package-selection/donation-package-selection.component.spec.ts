import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IDonationPackageEvent } from '../../interfaces/shop.interfaces';

import { DonationPackageSelectionComponent } from './donation-package-selection.component';

describe('DonationPackageSelectionComponent', () => {
  let component: DonationPackageSelectionComponent;
  let fixture: ComponentFixture<DonationPackageSelectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DonationPackageSelectionComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DonationPackageSelectionComponent);
    component = fixture.componentInstance;
    component.cartItems = [];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps package copy on Helm cards', () => {
    const text = fixture.nativeElement.textContent as string;
    const cards = fixture.nativeElement.querySelectorAll('[hlmCard], hlm-card, [data-slot="card"]');

    expect(text).toContain('Step 2');
    expect(text).toContain('Select a Package');
    expect(text).toContain('Small Point Pack');
    expect(text).toContain('300');
    expect(text).toContain('Medium Point Pack');
    expect(text).toContain('Large Point Pack');
    expect(text).toContain('Huge Point Pack');
    expect(text).toContain('Gigantic Point Pack');
    expect(text).toContain('$2.50');
    expect(text).toContain('$50.00');
    expect(cards.length).toBe(5);
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
    expect(fixture.nativeElement.querySelector('.package-card')).toBeNull();
  });

  it('emits add and remove package events from the Helm card controls', () => {
    const events: IDonationPackageEvent[] = [];
    component.packageSelected.subscribe((event) => events.push(event));

    const cards = Array.from(
      fixture.nativeElement.querySelectorAll('[hlmCard], hlm-card, [data-slot="card"]')
    ) as HTMLElement[];
    const smallPack = cards.find((card) => card.textContent?.includes('Small Point Pack'));
    const add = smallPack?.querySelector('[data-action="add"]') as HTMLElement;
    const remove = smallPack?.querySelector('[data-action="remove"]') as HTMLElement;

    expect(smallPack).toBeTruthy();
    expect(add).toBeTruthy();
    expect(remove).toBeTruthy();

    add.click();
    remove.click();

    expect(events).toEqual([
      { pkg: component.packages[0], type: 'add' },
      { pkg: component.packages[0], type: 'remove' },
    ]);
  });
});
