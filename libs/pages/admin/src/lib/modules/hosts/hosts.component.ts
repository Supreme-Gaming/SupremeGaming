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

  public formatBytes(bytes?: number): string {
    if (bytes == null) {
      return 'Unavailable';
    }

    return formatBytes(bytes);
  }
}
