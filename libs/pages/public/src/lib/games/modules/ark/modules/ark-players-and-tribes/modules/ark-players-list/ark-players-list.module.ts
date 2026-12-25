import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { ArkPlayersListComponent } from './ark-players-list.component';

const routes: Routes = [
  {
    path: '',
    component: ArkPlayersListComponent,
    data: { reuse: true },
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), ArkPlayersListComponent],
})
export class ArkPlayersListModule {}
