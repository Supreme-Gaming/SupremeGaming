import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LandingComponent } from './landing.component';

describe('LandingComponent', () => {
  let component: LandingComponent;
  let fixture: ComponentFixture<LandingComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [LandingComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(LandingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the landing heading without 1140 grid chrome', () => {
    expect(fixture.nativeElement.textContent).toContain('All the fun, less of the grind');
    expect(fixture.nativeElement.querySelector('.container12')).toBeNull();
  });
});
