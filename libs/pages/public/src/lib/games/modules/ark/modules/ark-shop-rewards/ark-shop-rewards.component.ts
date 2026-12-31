import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RewardsListComponent } from '@supremegaming/ui';

@Component({
    selector: 'supremegaming-ark-shop-rewards',
    templateUrl: './ark-shop-rewards.component.html',
    styleUrls: ['./ark-shop-rewards.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RewardsListComponent]
})
export class ArkShopRewardsComponent {}
