import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { HostServerRecord } from '@supremegaming/common/interfaces';
import { HostServersService } from '@supremegaming/data-access';

import { AdminHostsComponent } from './hosts.component';

describe('AdminHostsComponent', () => {
  let fixture: ComponentFixture<AdminHostsComponent>;
  let hosts: { getHosts: jest.Mock };

  const host: HostServerRecord = {
    id: 'host-1',
    agentId: 'agent-1',
    status: 'ready',
    hostname: 'box-1',
    lastHeartbeat: new Date(Date.now() - 3000).toISOString(),
    system: {
      hostname: 'box-1',
      cpu: { model: 'EPYC', cores: 16, speedMhz: 3200 },
      memory: { totalBytes: 16 * 1024 ** 3, freeBytes: 8 * 1024 ** 3 },
      disks: [{ path: '/', totalBytes: 100 * 1024 ** 3, freeBytes: 40 * 1024 ** 3, availableBytes: 40 * 1024 ** 3 }],
      network: { interfaces: [], publicIp: '203.0.113.10' },
      os: { platform: 'linux', release: '6.1', arch: 'x64' },
    },
  };

  beforeEach(async () => {
    hosts = {
      getHosts: jest.fn(() => of([host])),
    };

    await TestBed.configureTestingModule({
      imports: [CommonModule, AdminHostsComponent],
      providers: [{ provide: HostServersService, useValue: hosts }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminHostsComponent);
  });

  it('renders host telemetry at a glance', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    const heading: HTMLElement = fixture.nativeElement.querySelector('h3');
    const agentMentions = text.split('agent-1').length - 1;

    expect(fixture.nativeElement.querySelector('hlm-card, [hlmCard]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('supremegaming-resource-card')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-status-dot')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-metric-stat')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-usage-bar')).toBeNull();
    expect(fixture.nativeElement.querySelector('[hlmBadge], hlm-badge, [data-slot="badge"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('hlm-progress, [hlmProgress]')).toBeTruthy();
    expect(statusBadge().classList.contains('bg-success')).toBe(true);
    expect(statusBadge().classList.contains('bg-failure')).toBe(false);
    expect(heading.textContent).toContain('box-1');
    expect(heading.textContent).not.toContain('agent-1');
    expect(agentMentions).toBe(0);
    expect(text).toContain('Host is ready');
    expect(text).toContain('Now');
    expect(text).not.toContain(host.lastHeartbeat);
    expect(text).toContain('EPYC');
    expect(text).toContain('203.0.113.10');
    expect(text).toContain('Last Heartbeat');
    expect(text).toContain('CPU');
    expect(text).toContain('Linux');
    expect(text).toContain('OS');
    expect(text).not.toContain('linux');
    expect(text).not.toContain('linux x64');
    expect(text).not.toContain('linux arm64');
    expect(text).toContain('RAM');
    expect(text).toContain('Disk /');
    expect(fixture.nativeElement.querySelector('h2')?.textContent).toContain('Game Hosts');

    fixture.destroy();
  }));

  it('marks ready hosts with success styling', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    const badge = statusBadge();

    expect(fixture.nativeElement.textContent).toContain('Host is ready');
    expect(badge.classList.contains('bg-success')).toBe(true);
    expect(badge.classList.contains('bg-failure')).toBe(false);

    fixture.destroy();
  }));

  it('marks offline hosts with failure styling', fakeAsync(() => {
    hosts.getHosts.mockReturnValue(of([{ ...host, status: 'offline' }]));
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    const badge = statusBadge();

    expect(fixture.nativeElement.textContent).toContain('Host is offline');
    expect(badge.classList.contains('bg-failure')).toBe(true);
    expect(badge.classList.contains('bg-success')).toBe(false);

    fixture.destroy();
  }));

  it('keeps registering hosts on the default badge', fakeAsync(() => {
    hosts.getHosts.mockReturnValue(of([{ ...host, status: 'registering' }]));
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    const badge = statusBadge();

    expect(fixture.nativeElement.textContent).toContain('Host is registering');
    expect(badge.classList.contains('bg-success')).toBe(false);
    expect(badge.classList.contains('bg-failure')).toBe(false);

    fixture.destroy();
  }));

  it('shows empty copy when no hosts are registered', fakeAsync(() => {
    hosts.getHosts.mockReturnValue(of([]));
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No registered hosts.');
    expect(fixture.nativeElement.querySelector('hlm-card, [hlmCard]')).toBeNull();

    fixture.destroy();
  }));

  it('formats Windows hosts with bitness', () => {
    expect(fixture.componentInstance.osLabel({ platform: 'win32', release: '10', arch: 'x64' })).toBe('Windows (64-bit)');
    expect(fixture.componentInstance.osLabel({ platform: 'win32', release: '10', arch: 'ia32' })).toBe('Windows (32-bit)');
    expect(fixture.componentInstance.osLabel({ platform: 'linux', release: '6.1', arch: 'x64' })).toBe('Linux');
  });

  it('titlecases CPU values without rewriting brand names', () => {
    expect(
      fixture.componentInstance.cpuLabel({
        ...host,
        system: {
          ...host.system,
          cpu: { model: 'unknown', cores: 14, speedMhz: 0 },
        },
      })
    ).toBe('Unknown · 14 Cores · 0 MHz');
    expect(
      fixture.componentInstance.cpuLabel({
        ...host,
        system: {
          ...host.system,
          cpu: { model: 'AMD EPYC 7402 24-Core Processor', cores: 32, speedMhz: 2795 },
        },
      })
    ).toBe('AMD EPYC 7402 24-Core Processor · 32 Cores · 2795 MHz');
  });

  it('polls hosts on the heartbeat cadence', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    expect(hosts.getHosts).toHaveBeenCalledTimes(1);

    tick(5000);
    expect(hosts.getHosts).toHaveBeenCalledTimes(2);

    fixture.destroy();
  }));

  it('keeps the last good host list when a poll fails', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('box-1');

    hosts.getHosts.mockReturnValue(throwError(() => new Error('hosts unavailable')));
    tick(5000);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('box-1');
    expect(fixture.nativeElement.textContent).not.toContain('No registered hosts.');

    fixture.destroy();
  }));

  function statusBadge(): HTMLElement {
    const badge: HTMLElement | null = fixture.nativeElement.querySelector('[data-slot="badge"]');

    if (!badge) {
      throw new Error('Host status badge is required');
    }

    return badge;
  }
});
