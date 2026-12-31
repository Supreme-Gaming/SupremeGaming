import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  let fixture: ComponentFixture<ButtonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, ButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ButtonComponent);
    fixture.detectChanges();
  });

  it('defaults to a large primary button', () => {
    expect(fixture.nativeElement.classList).toContain('large');
    expect(fixture.nativeElement.classList).toContain('variant-primary');
    expect(fixture.nativeElement.querySelector('button')).not.toBeNull();
  });

  it('applies compact size and secondary variant', () => {
    fixture.componentInstance.size = 'compact';
    fixture.componentInstance.variant = 'secondary';
    fixture.detectChanges();

    expect(fixture.nativeElement.classList).toContain('compact');
    expect(fixture.nativeElement.classList).toContain('variant-secondary');
  });

  it('applies the hero variant and renders the icon', () => {
    fixture.componentInstance.variant = 'hero';
    fixture.componentInstance.icon = 'north_east';
    fixture.detectChanges();

    expect(fixture.nativeElement.classList).toContain('variant-hero');
    expect(fixture.nativeElement.querySelector('.material-icons').textContent.trim()).toBe('north_east');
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
});
