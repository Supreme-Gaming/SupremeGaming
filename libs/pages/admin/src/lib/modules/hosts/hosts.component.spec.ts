import { join } from 'path';

import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { compile } from 'sass';
import { of } from 'rxjs';

import { HostServerRecord } from '@supremegaming/common/interfaces';
import { PipesModule } from '@supremegaming/common/ngx/core';
import { HostServersService } from '@supremegaming/data-access';
import { UiDashboardModule } from '@supremegaming/ui';

import { AdminHostsComponent } from './hosts.component';

describe('AdminHostsComponent', () => {
  let fixture: ComponentFixture<AdminHostsComponent>;
  let hosts: { getHosts: jest.Mock };
  let styleElement: HTMLStyleElement;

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
      imports: [CommonModule, UiDashboardModule, PipesModule],
      declarations: [AdminHostsComponent],
      providers: [{ provide: HostServersService, useValue: hosts }],
    }).compileComponents();

    const compiled = compile(join(process.cwd(), 'libs/pages/admin/src/lib/modules/hosts/hosts.component.scss'), {
      loadPaths: [process.cwd()],
    });
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(AdminHostsComponent);
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('renders host telemetry at a glance', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    const heading: HTMLElement = fixture.nativeElement.querySelector('h3');
    const header: HTMLElement = fixture.nativeElement.querySelector('.resource-card-header');
    const cpuMetric = Array.from(fixture.nativeElement.querySelectorAll('.metric-stat') as NodeListOf<HTMLElement>).find(
      (metric) => metric.textContent?.includes('CPU')
    );
    const cpuValue = cpuMetric?.querySelector('.metric-value');
    const agentMentions = text.split('agent-1').length - 1;

    expect(heading.textContent).toContain('box-1');
    expect(heading.textContent).not.toContain('agent-1');
    expect(agentMentions).toBe(0);
    expect(header.querySelector('.status-dot.online')).not.toBeNull();
    expect(text).not.toContain('Ready');
    expect(text).toContain('Now');
    expect(text).not.toContain(host.lastHeartbeat);
    expect(cpuValue?.getAttribute('title')).toBe('EPYC · 16 Cores · 3200 MHz');
    expect(text).toContain('EPYC');
    expect(text).toContain('203.0.113.10');
    expect(text).toContain('Last Heartbeat');
    expect(text).toContain('CPU');
    expect(text).toContain('Linux');
    expect(text).not.toContain('linux');
    expect(text).not.toContain('linux x64');
    expect(text).not.toContain('linux arm64');
    expect(fixture.nativeElement.querySelector('.usage-bar-fill')).not.toBeNull();

    const layout: HTMLElement = fixture.nativeElement.querySelector('.host-layout');
    const metricsRow: HTMLElement = fixture.nativeElement.querySelector('.host-metrics');
    const detailsRow: HTMLElement = fixture.nativeElement.querySelector('.host-details');
    const heartbeatMetric: HTMLElement = metricsRow.querySelector('supremegaming-metric-stat');
    const cpuMetricStat = Array.from(metricsRow.querySelectorAll('supremegaming-metric-stat')).find((metric) =>
      metric.textContent?.includes('CPU')
    );
    const osMetricStat = Array.from(detailsRow.querySelectorAll('supremegaming-metric-stat')).find((metric) =>
      metric.textContent?.includes('OS')
    );
    const osLabel: HTMLElement = osMetricStat?.querySelector('.metric-label');

    expect(metricsRow.compareDocumentPosition(detailsRow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(metricsRow.querySelector('supremegaming-usage-bar')).not.toBeNull();
    expect(detailsRow.textContent).toContain('Public IP');
    expect(detailsRow.textContent).toContain('OS');
    expect(detailsRow.querySelector('supremegaming-usage-bar')).toBeNull();
    expect(getComputedStyle(layout).gridTemplateColumns).toBe('max-content minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)');
    expect(getComputedStyle(metricsRow).gridTemplateColumns).toBe('subgrid');
    expect(getComputedStyle(detailsRow).gridTemplateColumns).toBe('subgrid');
    expect(heartbeatMetric).not.toBeNull();
    expect(getComputedStyle(heartbeatMetric).paddingRight).toBe('1rem');
    expect(cpuMetricStat).not.toBeNull();
    expect(osLabel?.textContent).toBe('OS');
    expect(osLabel?.classList).toContain('preserve-case');
    expect(fixture.nativeElement.querySelector('.page-heading h2')?.textContent).toContain('Game Hosts');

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
});
