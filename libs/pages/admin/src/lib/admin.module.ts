import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';

import { UiDashboardModule } from '@supremegaming/ui';

import { AdminComponent } from './components/admin/admin.component';
import { ConnectorsManageGuard } from './modules/connectors/guards/connectors-manage.guard';

const routes: Routes = [
  {
    path: '',
    component: AdminComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'hosts',
      },
      {
        path: 'hosts',
        loadChildren: () => import('./modules/hosts/hosts.module').then((m) => m.AdminHostsModule),
        data: {
          meta: {
            title: 'Admin Game Hosts',
          },
        },
      },
      {
        path: 'servers',
        loadChildren: () => import('./modules/servers/servers.module').then((m) => m.AdminServersModule),
        data: {
          meta: {
            title: 'Admin Game Servers',
          },
        },
      },
      {
        path: 'connectors',
        canActivate: [ConnectorsManageGuard],
        loadChildren: () => import('./modules/connectors/connectors.module').then((m) => m.AdminConnectorsModule),
        data: {
          meta: {
            title: 'Admin Connectors',
          },
        },
      },
    ],
  },
];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes), UiDashboardModule],
  declarations: [AdminComponent],
  exports: [RouterModule],
})
export class AdminModule {}
