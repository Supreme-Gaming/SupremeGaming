import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';

import { MetricStatComponent } from './metric-stat.component';

describe('MetricStatComponent', () => {
  let fixture: ComponentFixture<MetricStatComponent>;
  let styleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MetricStatComponent],
    }).compileComponents();

    const compiled = compile(
      join(process.cwd(), 'libs/ui/src/lib/modules/dashboard/components/metric-stat/metric-stat.component.scss'),
      { loadPaths: [process.cwd()] }
    );
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(MetricStatComponent);
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('renders the metric label and value', () => {
    fixture.componentInstance.label = 'RAM';
    fixture.componentInstance.value = '8 GB free';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('RAM');
    expect(fixture.nativeElement.textContent).toContain('8 GB free');
  });

  it('truncates the value with ellipsis and exposes the full text as a title', () => {
    fixture.componentInstance.label = 'CPU';
    fixture.componentInstance.value = 'EPYC · 16 cores · 3200 MHz';
    fixture.detectChanges();

    const value: HTMLElement = fixture.nativeElement.querySelector('.metric-value');
    const styles = getComputedStyle(value);

    expect(value.getAttribute('title')).toBe('EPYC · 16 cores · 3200 MHz');
    expect(styles.overflow).toBe('hidden');
    expect(styles.textOverflow).toBe('ellipsis');
    expect(styles.whiteSpace).toBe('nowrap');
  });

  it('keeps a titlecased label when uppercase is disabled', () => {
    fixture.componentInstance.label = 'Last Heartbeat';
    fixture.componentInstance.value = 'now';
    fixture.componentInstance.uppercase = false;
    fixture.detectChanges();

    const label: HTMLElement = fixture.nativeElement.querySelector('.metric-label');

    expect(label.textContent).toBe('Last Heartbeat');
    expect(getComputedStyle(label).textTransform).toBe('none');
  });
});

