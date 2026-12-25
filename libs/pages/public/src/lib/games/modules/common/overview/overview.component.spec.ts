import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OverviewComponent } from './overview.component';

describe('OverviewComponent', () => {
  let component: OverviewComponent;
  let fixture: ComponentFixture<OverviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OverviewComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(OverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the games heading without 1140 grid chrome', () => {
    expect(fixture.nativeElement.textContent).toContain('Games');
    expect(fixture.nativeElement.textContent).toContain('We have all the games');
    expect(fixture.nativeElement.querySelector('.container12')).toBeNull();
    expect(fixture.nativeElement.querySelector('.column12')).toBeNull();
  });
});
