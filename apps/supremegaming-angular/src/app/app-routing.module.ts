import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Routes, RouterModule, RouteReuseStrategy } from '@angular/router';

import { AdminViewGuard } from '@supremegaming/common/ngx/auth';
import { ReuseRouteStrategy } from '@supremegaming/common/ngx/core';

const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('@supremegaming/pages/public').then((m) => m.LandingModule),
  },
  {
    path: 'helm',
    loadChildren: () => import('@supremegaming/pages/public').then((m) => m.HelmSampleModule),
    data: {
      meta: {
        title: 'Helm sample',
      },
    },
  },
  {
    path: 'community',
    loadChildren: () => import('@supremegaming/pages/public').then((m) => m.CommunityModule),
  },
  {
    path: 'games',
    loadChildren: () => import('@supremegaming/pages/public').then((m) => m.GamesModule),
  },
  {
    path: 'donate',
    loadChildren: () => import('@supremegaming/pages/public').then((m) => m.DonationModule),
    data: {
      meta: {
        title: 'Donate and Support the Community',
      },
    },
  },
  {
    path: 'admin',
    canActivate: [AdminViewGuard],
    loadChildren: () => import('@supremegaming/pages/admin').then((m) => m.AdminModule),
    data: {
      meta: {
        title: 'Admin',
      },
    },
  },
];

@NgModule({
  imports: [CommonModule, RouterModule.forRoot(routes)],
  providers: [{ provide: RouteReuseStrategy, useClass: ReuseRouteStrategy }],
  declarations: [],
  exports: [RouterModule],
})
export class AppRoutingModule {}
