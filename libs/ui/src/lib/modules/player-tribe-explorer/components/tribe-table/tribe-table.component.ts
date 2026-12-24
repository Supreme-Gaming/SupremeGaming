import { Component, ChangeDetectionStrategy } from '@angular/core';

import { TribeLookup } from '@supremegaming/common/interfaces';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';
import { CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf } from '@angular/cdk/scrolling';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IncludesPipe } from '@supremegaming/common/ngx/core';

@Component({
    selector: 'supremegaming-tribe-table',
    templateUrl: './tribe-table.component.html',
    styleUrls: ['./tribe-table.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf, RouterLink, RouterLinkActive, IncludesPipe]
})
export class TribeTableComponent extends AbstractResourceTableComponent<TribeLookup> {}
