import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';

import { UsageBarComponent } from './usage-bar.component';

describe('UsageBarComponent', () => {
  let fixture: ComponentFixture<UsageBarComponent>;
  let styleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [UsageBarComponent],
    }).compileComponents();

    const compiled = compile(
      join(process.cwd(), 'libs/ui/src/lib/modules/dashboard/components/usage-bar/usage-bar.component.scss'),
      { loadPaths: [process.cwd()] }
    );
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(UsageBarComponent);
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('renders used capacity and the caption', () => {
    fixture.componentInstance.label = 'RAM';
    fixture.componentInstance.usedPercent = 50;
    fixture.componentInstance.caption = '8.0 GB free / 16.0 GB';
    fixture.detectChanges();

    const fill: HTMLElement = fixture.nativeElement.querySelector('.usage-bar-fill');

    expect(fixture.nativeElement.textContent).toContain('RAM');
    expect(fixture.nativeElement.textContent).toContain('8.0 GB free / 16.0 GB');
    expect(fill.style.width).toBe('50%');
  });

  it('renders the capacity track as a rounded pill', () => {
    fixture.detectChanges();

    const track: HTMLElement = fixture.nativeElement.querySelector('.usage-bar-track');
    const fill: HTMLElement = fixture.nativeElement.querySelector('.usage-bar-fill');

    expect(getComputedStyle(track).borderRadius).toBe('999px');
    expect(getComputedStyle(track).overflow).toBe('hidden');
    expect(getComputedStyle(fill).borderRadius).toBe('999px');
  });
});
