import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { DonatePaypalComponent } from './donate-paypal.component';

const routes: Routes = [
  {
    path: '',
    component: DonatePaypalComponent,
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), DonatePaypalComponent],
})
export class DonatePaypalModule {}
