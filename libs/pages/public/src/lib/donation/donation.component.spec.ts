import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { DonationComponent } from './donation.component';

describe('DonationComponent', () => {
  let component: DonationComponent;
  let fixture: ComponentFixture<DonationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DonationComponent, RouterTestingModule],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DonationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders the hero and the two donation section buttons', () => {
    const text = fixture.nativeElement.textContent;

    expect(component).toBeTruthy();
    expect(text).toContain('Keep The');
    expect(text).toContain('Lights On');
    expect(text).toContain('Donate');
    expect(text).toContain('Donation System');
  });
});
