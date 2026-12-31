import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

import { SimplifiedArkSupplyDropTableCrate } from '@supremegaming/common/interfaces';
import { DecimalPipe } from '@angular/common';

import { CardComponent } from '../../../layout/components/card/card.component';

@Component({
    selector: 'supremegaming-ark-loot-crate',
    templateUrl: './ark-loot-crate.component.html',
    styleUrls: ['./ark-loot-crate.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DecimalPipe, CardComponent]
})
export class ArkLootCrateComponent {
  @Input()
  public crate: SimplifiedArkSupplyDropTableCrate;
}
