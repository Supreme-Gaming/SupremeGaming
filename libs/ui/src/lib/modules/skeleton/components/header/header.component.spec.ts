import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { EnvironmentService } from '@supremegaming/common/ngx/core';
import { SessionService, UserSession } from '@supremegaming/data-access';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let sessions: { current: jest.Mock; logout: jest.Mock };

  beforeEach(async () => {
    sessions = {
      current: jest.fn(() => of(null)),
      logout: jest.fn(() => of(undefined)),
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule],
      declarations: [HeaderComponent],
      providers: [
        {
          provide: EnvironmentService,
          useValue: {
            value: () => 'http://api',
          },
        },
        {
          provide: SessionService,
          useValue: sessions,
        },
      ],
    }).compileComponents();
  });

  function render(): void {
    fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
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

    const logout: HTMLAnchorElement = Array.from(fixture.nativeElement.querySelectorAll('a')).find(
      (anchor: HTMLAnchorElement) => anchor.textContent?.includes('Logout')
    ) as HTMLAnchorElement;

    logout.click();
    fixture.detectChanges();

    expect(sessions.logout).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('a[href*="/auth/steam"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Edgar');
  });
});
