import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';

import { HostServerRecord } from '@supremegaming/common/interfaces';
import { HostServersService } from '@supremegaming/data-access';
import { UiDashboardModule } from '@supremegaming/ui';

import { AdminHostsComponent } from './hosts.component';

describe('AdminHostsComponent', () => {
  let fixture: ComponentFixture<AdminHostsComponent>;
  let hosts: { getHosts: jest.Mock };

  const host: HostServerRecord = {
    id: 'host-1',
    agentId: 'agent-1',
    status: 'ready',
    hostname: 'box-1',
    lastHeartbeat: '2026-12-20T04:00:00.000Z',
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
      imports: [CommonModule, UiDashboardModule],
      declarations: [AdminHostsComponent],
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

    expect(heading.textContent).toContain('box-1');
    expect(heading.textContent).not.toContain('agent-1');
    expect(agentMentions).toBe(1);
    expect(fixture.nativeElement.querySelector('.status-dot.online')).not.toBeNull();
    expect(text).not.toContain('Ready');
    expect(text).toContain('EPYC');
    expect(text).toContain('203.0.113.10');
    expect(text).toContain('linux');
    expect(fixture.nativeElement.querySelector('.usage-bar-fill')).not.toBeNull();

    fixture.destroy();
  }));

  it('polls hosts on the heartbeat cadence', fakeAsync(() => {
    fixture.detectChanges();
    tick();
    expect(hosts.getHosts).toHaveBeenCalledTimes(1);

    tick(5000);
    expect(hosts.getHosts).toHaveBeenCalledTimes(2);

    fixture.destroy();
  }));
});
