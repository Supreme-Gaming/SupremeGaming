import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ArkLootTableComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-supply-drops',
    templateUrl: './ark-supply-drops.component.html',
    styleUrls: ['./ark-supply-drops.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [ArkLootTableComponent]
})
export class ArkSupplyDropsComponent {}
