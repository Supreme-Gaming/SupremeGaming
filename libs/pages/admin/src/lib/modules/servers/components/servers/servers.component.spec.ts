import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { GameServersService, HostServersService } from '@supremegaming/data-access';
import { HlmDialogService } from '@supremegaming/ui/helm/dialog';

import { AdminServersComponent } from './servers.component';

describe('AdminServersComponent', () => {
  let fixture: ComponentFixture<AdminServersComponent>;
  let gameServers: { getServers: jest.Mock };
  let hosts: { getHosts: jest.Mock };
  let dialog: { open: jest.Mock };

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
    dialog = {
      open: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, AdminServersComponent],
      providers: [
        { provide: GameServersService, useValue: gameServers },
        { provide: HostServersService, useValue: hosts },
        { provide: HlmDialogService, useValue: dialog },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminServersComponent);
    fixture.detectChanges();
  });

  it('lists map name, game type, port, and host in a Helm table', () => {
    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('table.server-table')).toBeNull();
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

    fixture.nativeElement.querySelector('tbody tr').click();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/servers', 'server-1']);
  });

  it('shows an enabled Import button and an Add button', () => {
    const importButton: HTMLButtonElement | null = fixture.nativeElement.querySelector('button[hlmBtn]');
    const addButton: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a[hlmBtn]');

    expect(fixture.nativeElement.querySelector('supremegaming-button')).toBeNull();
    expect(importButton).toBeTruthy();
    expect(importButton?.textContent).toContain('Import');
    expect(importButton?.disabled).toBe(false);
    expect(addButton).toBeTruthy();
    expect(addButton?.textContent).toContain('Add');
    expect(addButton?.getAttribute('href')).toBe('/admin/servers/new');
  });

  it('opens the import dialog when Import is clicked', () => {
    const open = jest.spyOn(fixture.componentInstance, 'openImport');
    const importButton: HTMLButtonElement | null = fixture.nativeElement.querySelector('button[hlmBtn]');

    importButton?.click();

    expect(open).toHaveBeenCalled();
  });

  it('shows empty copy when no game servers are registered', async () => {
    gameServers.getServers.mockReturnValue(of([]));
    fixture = TestBed.createComponent(AdminServersComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No registered game servers.');
    expect(fixture.nativeElement.querySelector('table[hlmTable], [data-slot="table"]')).toBeNull();
  });
});
