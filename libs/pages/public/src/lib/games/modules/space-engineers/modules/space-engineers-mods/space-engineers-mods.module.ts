import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { SpaceEngineersModsComponent } from './space-engineers-mods.component';

const routes: Routes = [
  {
    path: '',
    component: SpaceEngineersModsComponent,
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), SpaceEngineersModsComponent],
})
export class SpaceEngineersModsModule {}
