import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { AtlasPlayerListComponent } from './atlas-player-list.component';

const routes: Routes = [
  {
    path: '',
    component: AtlasPlayerListComponent,
    data: { reuse: true },
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), AtlasPlayerListComponent],
})
export class AtlasPlayerListModule {}
