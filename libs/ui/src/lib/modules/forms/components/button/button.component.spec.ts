import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { compile } from 'sass';

import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  let fixture: ComponentFixture<ButtonComponent>;
  let styleElement: HTMLStyleElement;
  let parentStyleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [ButtonComponent],
    }).compileComponents();

    const compiled = compile(
      join(process.cwd(), 'libs/ui/src/lib/modules/forms/components/button/button.component.scss'),
      { loadPaths: [process.cwd()] }
    );
    parentStyleElement = document.createElement('style');
    parentStyleElement.textContent =
      'div.secondary[data-parent] { background: rgb(158, 255, 233); color: rgb(15, 17, 33); opacity: 0.85; }';
    document.head.appendChild(parentStyleElement);

    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css
      .replace(/:host/g, '[data-button-host]')
      .replace(/[^{}]*:hover[^{]*\{[^}]*\}/g, '');
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(ButtonComponent);
    fixture.nativeElement.setAttribute('data-button-host', '');
    fixture.nativeElement.setAttribute('data-parent', '');
    fixture.detectChanges();
  });

  afterEach(() => {
    styleElement.remove();
    parentStyleElement.remove();
  });

  it('defaults to a large primary button', () => {
    expect(fixture.nativeElement.classList).toContain('large');
    expect(fixture.nativeElement.classList).toContain('primary');
    expect(fixture.nativeElement.querySelector('button')).not.toBeNull();
  });

  it('applies compact size and secondary variant', () => {
    fixture.componentInstance.size = 'compact';
    fixture.componentInstance.variant = 'secondary';
    fixture.detectChanges();

    expect(fixture.nativeElement.classList).toContain('compact');
    expect(fixture.nativeElement.classList).toContain('secondary');
  });

  it('uses a support outline for secondary and does not keep a mint fill', () => {
    fixture.componentInstance.variant = 'secondary';
    fixture.detectChanges();

    const styles = getComputedStyle(fixture.nativeElement);

    expect(normalizeColor(styles.color)).toBe('rgb(213, 215, 228)');
    expect(normalizeColor(styles.borderTopColor)).toBe('rgb(213, 215, 228)');
    expect(['rgba(0, 0, 0, 0)', 'transparent', '']).toContain(styles.backgroundColor);
  });

  it('renders a material icon before the label', () => {
    fixture.componentInstance.icon = 'add';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.material-icons').textContent.trim()).toBe('add');
  });

  it('disables the native button', () => {
    fixture.componentInstance.disabled = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
    expect(fixture.nativeElement.classList).toContain('disabled');
  });

  it('navigates when a router link is set', () => {
    fixture.componentInstance.routerLink = ['/admin/servers/new'];
    fixture.detectChanges();

    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');

    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe('/admin/servers/new');
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});

function normalizeColor(value: string): string {
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);

    return `rgb(${red}, ${green}, ${blue})`;
  }

  return value;
}
