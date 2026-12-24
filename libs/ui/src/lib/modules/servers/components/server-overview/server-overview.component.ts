import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { Observable } from 'rxjs';
import { shareReplay } from 'rxjs/operators';

import { GameServer } from '@supremegaming/common/interfaces';
import { ServersService } from '@supremegaming/data-access';
import { HlmBadgeImports } from '@supremegaming/ui/helm/badge';
import { HlmButtonImports } from '@supremegaming/ui/helm/button';
import { HlmCardImports } from '@supremegaming/ui/helm/card';

import { CopyComponent } from '../../../interactions/components/copy/copy.component';

@Component({
    selector: 'supremegaming-server-overview',
    templateUrl: './server-overview.component.html',
    styleUrls: ['./server-overview.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [CopyComponent, AsyncPipe, HlmCardImports, HlmBadgeImports, HlmButtonImports]
})
export class ServerOverviewComponent implements OnInit {
  @Input()
  public server: GameServer;

  @Input()
  public queryStatus = true;

  public connection: SafeUrl;

  public status: Observable<string>;

  constructor(private sanitizer: DomSanitizer, private ss: ServersService) {}

  public ngOnInit(): void {
    this.connection = this.sanitizer.bypassSecurityTrustUrl(`steam://connect/${this.server.host}:${this.server.port}`);
    this.status = this.ss.getServerStatus(this.server).pipe(shareReplay());
  }
}
