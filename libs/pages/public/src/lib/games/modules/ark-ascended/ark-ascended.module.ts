import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';

import { UiSkeletonModule } from '@supremegaming/ui';

import { ArkAscendedComponent } from './ark-ascended.component';

const routes: Routes = [
  {
    path: '',
    component: ArkAscendedComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'players-and-tribes',
      },
      {
        path: 'players-and-tribes',
        loadChildren: () =>
          import('../ark/modules/ark-players-and-tribes/ark-players-and-tribes.module').then((m) => m.ArkPlayersAndTribesModule),
        data: {
          game: 'ark-ascended',
          meta: {
            title: 'Ark Survival Ascended Player & Tribe Explorer',
          },
        },
      },
    ],
  },
];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes), UiSkeletonModule],
  declarations: [ArkAscendedComponent],
})
export class ArkAscendedModule {}
