import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { ArkShopRewardsComponent } from './ark-shop-rewards.component';

const routes: Routes = [
  {
    path: '',
    component: ArkShopRewardsComponent,
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), ArkShopRewardsComponent],
})
export class ArkShopRewardsModule {}
