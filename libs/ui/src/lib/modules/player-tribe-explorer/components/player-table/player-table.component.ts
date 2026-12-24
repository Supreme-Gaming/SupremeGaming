import { DatePipe } from '@angular/common';
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf } from '@angular/cdk/scrolling';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { PlayerLookup } from '@supremegaming/common/interfaces';
import { IncludesPipe } from '@supremegaming/common/ngx/core';
import { HlmTableImports } from '@supremegaming/ui/helm/table';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
    selector: 'supremegaming-player-table',
    templateUrl: './player-table.component.html',
    styleUrls: ['./player-table.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
      CdkVirtualScrollViewport,
      CdkFixedSizeVirtualScroll,
      CdkVirtualForOf,
      RouterLink,
      RouterLinkActive,
      DatePipe,
      IncludesPipe,
      HlmTableImports,
    ]
})
export class PlayerTableComponent extends AbstractResourceTableComponent<PlayerLookup> {
  @Input()
  public columnsVisible: Array<string>;
}
