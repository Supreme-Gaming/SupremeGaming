import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { compile, compileString } from 'sass';

import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  let fixture: ComponentFixture<ButtonComponent>;
  let styleElement: HTMLStyleElement;
  let parentStyleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ButtonComponent],
    }).compileComponents();

    const compiled = compile(join(__dirname, 'button.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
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
    expect(fixture.nativeElement.classList).toContain('variant-primary');
    expect(fixture.nativeElement.querySelector('button')).not.toBeNull();
  });

  it('uses the public primary pill as the default look', () => {
    const styles = getComputedStyle(fixture.nativeElement);

    expect(normalizeColor(styles.backgroundColor)).toBe('rgb(158, 255, 233)');
    expect(normalizeColor(styles.color)).toBe('rgb(15, 15, 15)');
    expect(styles.borderRadius).toBe('12px');
    expect(styles.textTransform).toBe('uppercase');
    expect(styles.fontFamily).toContain('Roboto Mono');
  });

  it('applies compact size and secondary variant', () => {
    fixture.componentInstance.size = 'compact';
    fixture.componentInstance.variant = 'secondary';
    fixture.detectChanges();

    expect(fixture.nativeElement.classList).toContain('compact');
    expect(fixture.nativeElement.classList).toContain('variant-secondary');
  });

  it('uses the dark nav pill look for secondary', () => {
    fixture.componentInstance.variant = 'secondary';
    fixture.detectChanges();

    const styles = getComputedStyle(fixture.nativeElement);

    expect(normalizeColor(styles.backgroundColor)).toBe('rgb(15, 15, 15)');
    expect(normalizeColor(styles.color)).toBe('rgb(129, 128, 126)');
    expect(styles.borderRadius).toBe('12px');
  });

  it('uses the hero card link look for the hero variant', () => {
    fixture.componentInstance.variant = 'hero';
    fixture.componentInstance.icon = 'north_east';
    fixture.detectChanges();

    const styles = getComputedStyle(fixture.nativeElement);
    const icon = fixture.nativeElement.querySelector('.material-icons');
    const iconStyles = getComputedStyle(icon);

    expect(['rgba(0, 0, 0, 0)', 'transparent', '']).toContain(styles.backgroundColor);
    expect(normalizeColor(styles.color)).toBe('rgb(255, 255, 255)');
    expect(normalizeColor(iconStyles.backgroundColor)).toBe('rgb(255, 255, 255)');
    expect(normalizeColor(iconStyles.color)).toBe('rgb(15, 15, 15)');
    expect(iconStyles.borderRadius).toBe('100px');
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

  it('uses an external href when one is set', () => {
    fixture.componentInstance.href = 'http://api/auth/steam';
    fixture.detectChanges();

    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');

    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe('http://api/auth/steam');
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('opens an external href in a new tab when target is set', () => {
    fixture.componentInstance.href = 'https://www.patreon.com/supremegaming';
    fixture.componentInstance.target = '_blank';
    fixture.detectChanges();

    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');

    expect(link.getAttribute('href')).toBe('https://www.patreon.com/supremegaming');
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('keeps the default pill when leftover form styles are present', () => {
    const forms = compileString("@import 'libs/scss/mixins';\n@import 'libs/scss/modules/forms';", {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    const formsStyle = document.createElement('style');
    formsStyle.textContent = forms.css;
    document.head.appendChild(formsStyle);

    const styles = getComputedStyle(fixture.nativeElement);

    expect(styles.display).toBe('inline-flex');
    expect(styles.marginTop).toBe('0px');
    expect(styles.borderTopWidth).toBe('0px');

    formsStyle.remove();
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
