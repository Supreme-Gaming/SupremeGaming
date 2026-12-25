import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { SessionService, UserSession } from '@supremegaming/common/ngx/auth';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let sessions: { current: jest.Mock; logout: jest.Mock; steamLoginHref: jest.Mock };

  beforeEach(async () => {
    sessions = {
      current: jest.fn(() => of(null)),
      logout: jest.fn(() => of(undefined)),
      steamLoginHref: jest.fn((page: string) => `http://api/auth/steam?returnTo=${encodeURIComponent(page)}`),
    };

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

  function render(): void {
    fixture?.destroy();
    document.querySelectorAll('.cdk-overlay-container').forEach((container) => {
      container.replaceChildren();
    });
    fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
  }

  function openAccountMenu(): void {
    const trigger = Array.from(fixture.nativeElement.querySelectorAll('button')).find((button: HTMLButtonElement) =>
      button.textContent?.includes('Edgar')
    ) as HTMLButtonElement;

    trigger.click();
    fixture.detectChanges();
  }

  function findAnchor(label: string): HTMLAnchorElement | undefined {
    return Array.from(document.querySelectorAll('a')).find((anchor: HTMLAnchorElement) =>
      anchor.textContent?.includes(label)
    ) as HTMLAnchorElement | undefined;
  }

  function openMenu(label: string): void {
    const trigger = Array.from(fixture.nativeElement.querySelectorAll('button')).find((button: HTMLButtonElement) =>
      button.textContent?.includes(label)
    ) as HTMLButtonElement;

    trigger.click();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  }

  function openPanel(): HTMLElement {
    const panels = document.querySelectorAll('[data-slot="navigation-menu-content"]');

    return panels[panels.length - 1] as HTMLElement;
  }

  it('links login to steam with the current page', () => {
    render();

    const page = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    const login: HTMLAnchorElement = fixture.nativeElement.querySelector('a[href*="/auth/steam"]');

    expect(login.textContent).toContain('Login');
    expect(login.getAttribute('href')).toBe(`http://api/auth/steam?returnTo=${encodeURIComponent(page)}`);
  });

  it('shows the steam name and clears it after logout', () => {
    const session: UserSession = { id: 'user-1', permissions: [], displayName: 'Edgar' };

    sessions.current.mockReturnValue(of(session));
    render();

    expect(fixture.nativeElement.textContent).toContain('Edgar');
    expect(fixture.nativeElement.querySelector('a[href*="/auth/steam"]')).toBeNull();

    openAccountMenu();

    const logout = findAnchor('Logout') as HTMLAnchorElement;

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
    openAccountMenu();

    const admin = findAnchor('Admin');

    expect(admin).toBeDefined();
    expect(admin?.getAttribute('href')).toBe('/admin');
  });

  it('hides Admin when the session lacks admin.view', () => {
    const session: UserSession = { id: 'user-1', permissions: [], displayName: 'Edgar' };

    sessions.current.mockReturnValue(of(session));
    render();
    openAccountMenu();

    expect(document.body.textContent).not.toContain('Admin');
  });

  it('renders Helm navigation for Community, Games, and Donate', () => {
    render();

    const nav = fixture.nativeElement.querySelector('[data-slot="navigation-menu"]');
    expect(nav).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Community');
    expect(fixture.nativeElement.textContent).toContain('Games');
    expect(fixture.nativeElement.textContent).toContain('Donate');
    expect(fixture.nativeElement.querySelector('.module-navigation')).toBeNull();
  });

  it('keeps Login from rendering as an underlined Helm link', () => {
    render();

    const login: HTMLAnchorElement = fixture.nativeElement.querySelector('a[href*="/auth/steam"]');

    expect(login.className).toContain('no-underline');
  });

  it('gives Community, Games, and Donate panels a readable md width', fakeAsync(() => {
    render();

    openMenu('Community');
    expect(openPanel().className).toContain('md:w-96');

    render();
    openMenu('Games');
    expect(openPanel().className).toContain('md:w-[48rem]');

    render();
    openMenu('Donate');
    expect(openPanel().className).toContain('md:w-96');
  }));

  it('keeps every Games destination reachable from a viewport-fitted panel', fakeAsync(() => {
    render();
    openMenu('Games');

    const panel = openPanel();
    const destinations = [
      'Atlas',
      'Ark: Survival Evolved',
      'Ark: Survival Ascended',
      'Conan Exiles',
      'Space Engineers',
      "FAQ's",
    ];

    expect(panel.className).toContain('overflow-y-auto');
    expect(panel.className).toContain('max-h-[calc(100vh-6rem)]');
    expect(panel.querySelector('.md\\:grid-cols-3')).toBeTruthy();

    for (const destination of destinations) {
      expect(panel.textContent).toContain(destination);
    }
  }));
});
