import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';

import { PipesModule } from '@supremegaming/common/ngx/core';
import { UiDashboardModule } from '@supremegaming/ui';

import { AdminHostsComponent } from './hosts.component';

const routes: Routes = [
  {
    path: '',
    component: AdminHostsComponent,
  },
];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes), UiDashboardModule, PipesModule],
  declarations: [AdminHostsComponent],
})
export class AdminHostsModule {}
