import { DecimalPipe } from '@angular/common';
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

import { SimplifiedArkSupplyDropTableCrate } from '@supremegaming/common/interfaces';
import { HlmCardImports } from '@supremegaming/ui/helm/card';
import { HlmTableImports } from '@supremegaming/ui/helm/table';


@Component({
    selector: 'supremegaming-ark-loot-crate',
    templateUrl: './ark-loot-crate.component.html',
    styleUrls: ['./ark-loot-crate.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DecimalPipe, HlmCardImports, HlmTableImports]
})
export class ArkLootCrateComponent {
  @Input()
  public crate: SimplifiedArkSupplyDropTableCrate;
}
