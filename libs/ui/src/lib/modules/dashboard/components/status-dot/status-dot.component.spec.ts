import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';

import { StatusDotComponent } from './status-dot.component';

describe('StatusDotComponent', () => {
  let fixture: ComponentFixture<StatusDotComponent>;
  let styleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StatusDotComponent],
    }).compileComponents();

    const compiled = compile(
      join(process.cwd(), 'libs/ui/src/lib/modules/dashboard/components/status-dot/status-dot.component.scss'),
      { loadPaths: [process.cwd()] }
    );
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css.replace(/:host/g, '[data-status-dot-host]');
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(StatusDotComponent);
    fixture.nativeElement.setAttribute('data-status-dot-host', '');
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('renders the online marker', () => {
    fixture.componentInstance.status = 'online';
    fixture.componentInstance.label = 'Host is ready';
    fixture.detectChanges();

    const dot: HTMLElement = fixture.nativeElement.querySelector('.status-dot');

    expect(dot.classList).toContain('online');
    expect(dot.getAttribute('title')).toBe('Host is ready');
  });

  it('renders the offline marker', () => {
    fixture.componentInstance.status = 'offline';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.status-dot').classList).toContain('offline');
  });

  it('paints the offline marker failure red', () => {
    fixture.componentInstance.status = 'offline';
    fixture.detectChanges();

    const dot: HTMLElement = fixture.nativeElement.querySelector('.status-dot');
    const styles = getComputedStyle(dot);

    expect(styles.backgroundColor).toBe('rgb(255, 61, 0)');
    expect(styles.boxShadow).toContain('#ff3d00');
  });

  it('renders the busy marker', () => {
    fixture.componentInstance.status = 'busy';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.status-dot').classList).toContain('busy');
  });

  it('centers the marker vertically in its host', () => {
    fixture.detectChanges();

    const hostStyles = getComputedStyle(fixture.nativeElement);
    const dot: HTMLElement = fixture.nativeElement.querySelector('.status-dot');

    expect(hostStyles.display).toBe('inline-flex');
    expect(hostStyles.alignItems).toBe('center');
    expect(getComputedStyle(dot).verticalAlign).not.toBe('baseline');
  });
});
