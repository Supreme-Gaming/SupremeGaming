import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, of, timer } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';

import { HostServerRecord } from '@supremegaming/common/interfaces';
import { HostServersService } from '@supremegaming/data-access';

import { formatBytes } from '../../utilities/format-bytes';

@Component({
  selector: 'supremegaming-admin-hosts',
  templateUrl: './hosts.component.html',
  styleUrls: ['./hosts.component.scss'],
})
export class AdminHostsComponent implements OnInit, OnDestroy {
  public hosts: HostServerRecord[] = [];

  private latestHosts: HostServerRecord[] = [];
  private poll?: Subscription;

  constructor(private readonly hostServers: HostServersService) {}

  public ngOnInit(): void {
    this.poll = timer(0, 5000)
      .pipe(
        switchMap(() =>
          this.hostServers.getHosts().pipe(
            catchError(() => of(this.latestHosts)),
            tap((hosts) => {
              this.latestHosts = hosts;
            })
          )
        )
      )
      .subscribe((hosts) => {
        this.hosts = hosts;
      });
  }

  public ngOnDestroy(): void {
    this.poll?.unsubscribe();
  }

  public hostTitle(host: HostServerRecord): string {
    return host.hostname || host.agentId || host.id;
  }

  public statusDot(status?: string): 'online' | 'offline' | 'busy' {
    if (status === 'ready') {
      return 'online';
    }

    if (status === 'offline') {
      return 'offline';
    }

    return 'busy';
  }

  public statusLabel(status?: string): string {
    if (status === 'ready') {
      return 'Host is ready';
    }

    if (status === 'offline') {
      return 'Host is offline';
    }

    return 'Host is registering';
  }

  public formatBytes(bytes?: number): string {
    if (bytes == null) {
      return 'Unavailable';
    }

    return formatBytes(bytes);
  }

  public usageCaption(freeBytes?: number, totalBytes?: number): string {
    if (freeBytes == null || totalBytes == null) {
      return 'Unavailable';
    }

    return `${formatBytes(freeBytes)} free / ${formatBytes(totalBytes)}`;
  }

  public usedPercent(freeBytes?: number, totalBytes?: number): number {
    if (freeBytes == null || totalBytes == null || totalBytes <= 0) {
      throw new Error('Usage totals are required');
    }

    return Math.max(0, Math.min(100, ((totalBytes - freeBytes) / totalBytes) * 100));
  }
}
