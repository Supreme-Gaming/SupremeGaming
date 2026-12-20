import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MetricStatComponent } from './metric-stat.component';

describe('MetricStatComponent', () => {
  let fixture: ComponentFixture<MetricStatComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MetricStatComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MetricStatComponent);
  });

  it('renders the metric label and value', () => {
    fixture.componentInstance.label = 'RAM';
    fixture.componentInstance.value = '8 GB free';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('RAM');
    expect(fixture.nativeElement.textContent).toContain('8 GB free');
  });
});
