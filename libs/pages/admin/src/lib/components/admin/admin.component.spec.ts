import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { SessionService } from '@supremegaming/common/ngx/auth';
import { UiDashboardModule } from '@supremegaming/ui';

import { AdminComponent } from './admin.component';

describe('AdminComponent', () => {
  let fixture: ComponentFixture<AdminComponent>;
  let sessions: { hasPermission: jest.Mock };

  async function render(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, UiDashboardModule],
      declarations: [AdminComponent],
      providers: [{ provide: SessionService, useValue: sessions }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();
  }

  beforeEach(() => {
    sessions = {
      hasPermission: jest.fn(() => of(false)),
    };
  });

  it('groups Hosts and Servers under Infrastructure with icons', async () => {
    await render();

    const text = fixture.nativeElement.textContent;
    const icons = Array.from(fixture.nativeElement.querySelectorAll('.material-icons')).map((icon: HTMLElement) =>
      icon.textContent?.trim()
    );

    expect(text).toContain('Infrastructure');
    expect(text).toContain('Hosts');
    expect(text).toContain('Servers');
    expect(text).not.toContain('Game Hosts');
    expect(text).not.toContain('Game Servers');
    expect(text).not.toContain('Integrations');
    expect(icons).toEqual(['dns', 'sports_esports']);
    expect(fixture.nativeElement.querySelector('.admin-toc a')).toBeNull();
  });

  it('adds the Integrations nav item when the session has integrations.manage', async () => {
    sessions.hasPermission.mockReturnValue(of(true));
    await render();

    const text = fixture.nativeElement.textContent;
    const icons = Array.from(fixture.nativeElement.querySelectorAll('.material-icons')).map((icon: HTMLElement) =>
      icon.textContent?.trim()
    );

    expect(sessions.hasPermission).toHaveBeenCalledWith('integrations.manage');
    expect(text).toContain('Integrations');
    expect(icons).toEqual(['dns', 'sports_esports', 'cable']);
  });
});

