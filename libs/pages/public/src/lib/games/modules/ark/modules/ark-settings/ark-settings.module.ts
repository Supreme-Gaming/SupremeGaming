import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';

import { ArkSettingsComponent } from './ark-settings.component';


const routes: Routes = [
  {
    path: '',
    component: ArkSettingsComponent,
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), ArkSettingsComponent],
})
export class ArkSettingsModule {}
