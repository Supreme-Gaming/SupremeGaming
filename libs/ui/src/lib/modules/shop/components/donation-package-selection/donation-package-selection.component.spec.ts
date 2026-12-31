import { ComponentFixture, TestBed } from '@angular/core/testing';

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

  it('uses the shared public card component for donation packages', () => {
    const card: HTMLElement = fixture.nativeElement.querySelector('supremegaming-card.package-card');

    expect(card).not.toBeNull();
    expect(card.classList).toContain('hover');
    expect(fixture.nativeElement.querySelector('.wire-container')).toBeNull();
  });
});
