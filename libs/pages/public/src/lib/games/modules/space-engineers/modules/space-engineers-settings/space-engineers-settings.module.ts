import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { SpaceEngineersSettingsComponent } from './space-engineers-settings.component';

const routes: Routes = [
  {
    path: '',
    component: SpaceEngineersSettingsComponent,
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), SpaceEngineersSettingsComponent],
})
export class SpaceEngineersSettingsModule {}
