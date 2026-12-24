import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { SessionService } from '@supremegaming/common/ngx/auth';

import { AdminComponent } from './admin.component';

describe('AdminComponent', () => {
  let fixture: ComponentFixture<AdminComponent>;
  let sessions: { hasPermission: jest.Mock };

  async function render(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, AdminComponent],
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
    expect(text).not.toContain('Connectors');
    expect(icons).toEqual(['dns', 'sports_esports']);
    expect(fixture.nativeElement.querySelector('.admin-toc a')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-slot="sidebar"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('supremegaming-sticky-split-layout')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-section-nav')).toBeNull();
  });

  it('adds the Connectors nav item when the session has connectors.manage', async () => {
    sessions.hasPermission.mockReturnValue(of(true));
    await render();

    const text = fixture.nativeElement.textContent;
    const icons = Array.from(fixture.nativeElement.querySelectorAll('.material-icons')).map((icon: HTMLElement) =>
      icon.textContent?.trim()
    );

    expect(sessions.hasPermission).toHaveBeenCalledWith('connectors.manage');
    expect(text).toContain('Connectors');
    expect(icons).toEqual(['dns', 'sports_esports', 'cable']);
  });
});

