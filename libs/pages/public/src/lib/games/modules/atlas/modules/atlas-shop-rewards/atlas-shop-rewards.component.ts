import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RewardsListComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-atlas-shop-rewards',
    templateUrl: './atlas-shop-rewards.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RewardsListComponent]
})
export class AtlasShopRewardsComponent {}
