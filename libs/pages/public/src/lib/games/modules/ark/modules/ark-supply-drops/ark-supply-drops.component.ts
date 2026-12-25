import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ArkLootTableComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-supply-drops',
    templateUrl: './ark-supply-drops.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ArkLootTableComponent]
})
export class ArkSupplyDropsComponent {}
