import { Dialog } from '@angular/cdk/dialog';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { GameServersService, HostServersService } from '@supremegaming/data-access';

import { AdminServersComponent } from './servers.component';

describe('AdminServersComponent', () => {
  let fixture: ComponentFixture<AdminServersComponent>;
  let gameServers: { getServers: jest.Mock };
  let hosts: { getHosts: jest.Mock };

  beforeEach(async () => {
    gameServers = {
      getServers: jest.fn(() =>
        of([
          {
            id: 'server-1',
            host: 'host-1',
            port: 7777,
            rconport: 27020,
            game: 'ark-ascended',
            mapName: 'TheIsland_WP',
          },
        ])
      ),
    };
    hosts = {
      getHosts: jest.fn(() => of([{ id: 'host-1', hostname: 'box-1' }])),
    };

    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, AdminServersComponent],
      providers: [
        { provide: GameServersService, useValue: gameServers },
        { provide: HostServersService, useValue: hosts },
        { provide: Dialog, useValue: { open: jest.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminServersComponent);
    fixture.detectChanges();
  });

  it('lists map name, game type, port, and host in a table', () => {
    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('supremegaming-card-group')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-card-group-header')?.textContent).toContain('Game Servers');
    expect(fixture.nativeElement.querySelector('supremegaming-card')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-data-table')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('table')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('cdk-virtual-scroll-viewport')).toBeNull();
    expect(text).toContain('TheIsland_WP');
    expect(text).toContain('ark-ascended');
    expect(text).toContain('7777');
    expect(text).toContain('box-1');
    expect(fixture.nativeElement.querySelector('a[title="Edit server"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-ark-server-form')).toBeNull();
  });

  it('opens the edit page when a row is clicked', () => {
    const router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.nativeElement.querySelector('.data-table tbody tr').click();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/servers', 'server-1']);
  });

  it('shows an enabled Import button and an Add button', () => {
    const header = fixture.nativeElement.querySelector('supremegaming-card-group-header');
    const buttons: HTMLElement[] = Array.from(header?.querySelectorAll('supremegaming-button') ?? []);
    const importButton = buttons.find((button) => button.textContent?.includes('Import'));
    const addButton = buttons.find((button) => button.textContent?.includes('Add'));

    expect(header).not.toBeNull();
    expect(importButton).toBeDefined();
    expect(importButton?.classList).toContain('variant-secondary');
    expect(importButton?.classList).toContain('compact');
    expect(importButton?.querySelector('button')?.disabled).toBe(false);
    expect(addButton).toBeDefined();
    expect(addButton?.classList).toContain('variant-primary');
    expect(addButton?.querySelector('a')?.getAttribute('href')).toBe('/admin/servers/new');
  });

  it('opens the import dialog when Import is clicked', () => {
    const open = jest.spyOn(fixture.componentInstance, 'openImport');

    const buttons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('supremegaming-button'));
    const importButton = buttons.find((button) => button.textContent?.includes('Import'));
    importButton?.querySelector('button')?.click();

    expect(open).toHaveBeenCalled();
  });
});
