import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DonateInfoComponent } from './donate-info.component';

describe('DonateInfoComponent', () => {
  let component: DonateInfoComponent;
  let fixture: ComponentFixture<DonateInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DonateInfoComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DonateInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the donation info placeholder on a Helm card', () => {
    expect(fixture.nativeElement.textContent).toContain('Donation info goes here');
    expect(fixture.nativeElement.querySelector('[hlmCard], hlm-card')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.container12')).toBeNull();
  });
});
