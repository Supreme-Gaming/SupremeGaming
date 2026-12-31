import { join } from 'path';

import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { compile } from 'sass';
import { of } from 'rxjs';

import { SessionService, UserSession } from '@supremegaming/common/ngx/auth';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let sessions: { current: jest.Mock; logout: jest.Mock; steamLoginHref: jest.Mock };
  let styleElement: HTMLStyleElement;
  let compiledCss: string;

  beforeEach(async () => {
    sessions = {
      current: jest.fn(() => of(null)),
      logout: jest.fn(() => of(undefined)),
      steamLoginHref: jest.fn((page: string) => `http://api/auth/steam?returnTo=${encodeURIComponent(page)}`),
    };

    const compiled = compile(join(__dirname, 'header.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    compiledCss = compiled.css;
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, HeaderComponent],
      providers: [
        {
          provide: SessionService,
          useValue: sessions,
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    styleElement.remove();
  });

  function render(): void {
    fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
  }

  it('links login to steam with the current page', () => {
    render();

    const page = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    const loginButton: HTMLElement = fixture.nativeElement.querySelector('supremegaming-button');
    const login: HTMLAnchorElement = loginButton.querySelector('a[href*="/auth/steam"]');

    expect(loginButton.textContent).toContain('Login');
    expect(login.getAttribute('href')).toBe(`http://api/auth/steam?returnTo=${encodeURIComponent(page)}`);
  });

  it('shows the steam name and clears it after logout', () => {
    const session: UserSession = { id: 'user-1', permissions: [], displayName: 'Edgar' };

    sessions.current.mockReturnValue(of(session));
    render();

    expect(fixture.nativeElement.textContent).toContain('Edgar');
    expect(fixture.nativeElement.querySelector('a[href*="/auth/steam"]')).toBeNull();

    const logout: HTMLAnchorElement = Array.from(fixture.nativeElement.querySelectorAll('a')).find(
      (anchor: HTMLAnchorElement) => anchor.textContent?.includes('Logout')
    ) as HTMLAnchorElement;

    logout.click();
    fixture.detectChanges();

    expect(sessions.logout).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('a[href*="/auth/steam"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Edgar');
  });

  it('shows Admin when the session has admin.view', () => {
    const session: UserSession = { id: 'user-1', permissions: ['admin.view'], displayName: 'Edgar' };

    sessions.current.mockReturnValue(of(session));
    render();

    const admin = Array.from(fixture.nativeElement.querySelectorAll('a')).find((anchor: HTMLAnchorElement) =>
      anchor.textContent?.includes('Admin')
    ) as HTMLAnchorElement | undefined;

    expect(admin).toBeDefined();
    expect(admin?.getAttribute('href')).toBe('/admin');
  });

  it('hides Admin when the session lacks admin.view', () => {
    const session: UserSession = { id: 'user-1', permissions: [], displayName: 'Edgar' };

    sessions.current.mockReturnValue(of(session));
    render();

    expect(fixture.nativeElement.textContent).not.toContain('Admin');
  });

  it('draws a halo outline around the main nav', () => {
    render();

    const nav: HTMLElement = fixture.nativeElement.querySelector('.nav');
    const styles = getComputedStyle(nav);

    expect(['0px', 'none', '']).toContain(styles.borderTopWidth);
    expect(compiledCss).toMatch(/\.nav\s*\{[^}]*outline:\s*1px solid #262626/);
    expect(compiledCss).toMatch(/\.nav\s*\{[^}]*outline-offset:\s*1px/);
  });
});
