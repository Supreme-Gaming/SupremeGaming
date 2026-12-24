import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf } from '@angular/cdk/scrolling';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { TribeLookup } from '@supremegaming/common/interfaces';
import { IncludesPipe } from '@supremegaming/common/ngx/core';
import { HlmTableImports } from '@supremegaming/ui/helm/table';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
    selector: 'supremegaming-tribe-table',
    templateUrl: './tribe-table.component.html',
    styleUrls: ['./tribe-table.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
      CdkVirtualScrollViewport,
      CdkFixedSizeVirtualScroll,
      CdkVirtualForOf,
      RouterLink,
      RouterLinkActive,
      IncludesPipe,
      HlmTableImports,
    ]
})
export class TribeTableComponent extends AbstractResourceTableComponent<TribeLookup> {}
