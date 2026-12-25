import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterOutlet } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { SessionService } from '@supremegaming/common/ngx/auth';

import { AdminComponent } from './admin.component';

@Component({
  template: '<router-outlet></router-outlet>',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.Eager,
})
class AdminHostComponent {}

@Component({
  template: '',
  changeDetection: ChangeDetectionStrategy.Eager,
})
class BlankRouteComponent {}

describe('AdminComponent', () => {
  let fixture: ComponentFixture<AdminComponent | AdminHostComponent>;
  let router: Router;
  let sessions: { hasPermission: jest.Mock };

  async function render(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, AdminComponent],
      providers: [{ provide: SessionService, useValue: sessions }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();
  }

  async function renderRouted(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [
        CommonModule,
        RouterTestingModule.withRoutes([
          {
            path: 'admin',
            component: AdminComponent,
            children: [
              { path: 'hosts', component: BlankRouteComponent },
              {
                path: 'servers',
                children: [
                  { path: '', component: BlankRouteComponent },
                  { path: 'new', component: BlankRouteComponent },
                  { path: ':id', component: BlankRouteComponent },
                ],
              },
              { path: 'connectors', component: BlankRouteComponent },
            ],
          },
        ]),
        AdminHostComponent,
        AdminComponent,
        BlankRouteComponent,
      ],
      providers: [{ provide: SessionService, useValue: sessions }],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(AdminHostComponent);
    fixture.detectChanges();
  }

  function navLink(label: string): HTMLAnchorElement {
    const link = Array.from(
      fixture.nativeElement.querySelectorAll('a[data-slot="sidebar-menu-button"]')
    ).find((anchor: HTMLAnchorElement) => anchor.textContent?.includes(label));

    if (!link) {
      throw new Error(`Missing admin nav link: ${label}`);
    }

    return link as HTMLAnchorElement;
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

  it('marks Hosts active on the hosts route', async () => {
    await renderRouted();
    await router.navigateByUrl('/admin/hosts');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const hostsLink = navLink('Hosts');
    const serversLink = navLink('Servers');

    expect(hostsLink.getAttribute('data-active')).toBe('true');
    expect(hostsLink.getAttribute('aria-current')).toBe('page');
    expect(serversLink.getAttribute('data-active')).not.toBe('true');
    expect(serversLink.getAttribute('aria-current')).toBeNull();
  });

  it('keeps Servers active on nested create and edit routes', async () => {
    await renderRouted();
    await router.navigateByUrl('/admin/servers/new');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(navLink('Servers').getAttribute('data-active')).toBe('true');
    expect(navLink('Hosts').getAttribute('data-active')).not.toBe('true');

    await router.navigateByUrl('/admin/servers/server-1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(navLink('Servers').getAttribute('data-active')).toBe('true');
    expect(navLink('Hosts').getAttribute('data-active')).not.toBe('true');
  });
});

