import { Component } from '@angular/core';

import { TribeLookup } from '@supremegaming/common/interfaces';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
    selector: 'supremegaming-tribe-table',
    templateUrl: './tribe-table.component.html',
    styleUrls: ['./tribe-table.component.scss'],
    standalone: false
})
export class TribeTableComponent extends AbstractResourceTableComponent<TribeLookup> {}
