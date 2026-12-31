import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MetricStatComponent } from './metric-stat.component';

describe('MetricStatComponent', () => {
  let fixture: ComponentFixture<MetricStatComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MetricStatComponent],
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

  it('exposes the full value as a title', () => {
    fixture.componentInstance.label = 'CPU';
    fixture.componentInstance.value = 'EPYC · 16 cores · 3200 MHz';
    fixture.detectChanges();

    const value: HTMLElement = fixture.nativeElement.querySelector('.metric-value');

    expect(value.getAttribute('title')).toBe('EPYC · 16 cores · 3200 MHz');
  });

  it('keeps a titlecased label when uppercase is disabled', () => {
    fixture.componentInstance.label = 'Last Heartbeat';
    fixture.componentInstance.value = 'now';
    fixture.componentInstance.uppercase = false;
    fixture.detectChanges();

    const label: HTMLElement = fixture.nativeElement.querySelector('.metric-label');

    expect(label.textContent).toBe('Last Heartbeat');
    expect(label.classList).toContain('preserve-case');
  });
});
