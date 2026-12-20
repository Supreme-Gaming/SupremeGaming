import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { UiDashboardModule, UIFormsModule } from '@supremegaming/ui';

import { ArkServerFormComponent } from './components/ark-server-form/ark-server-form.component';
import { AtlasServerFormComponent } from './components/atlas-server-form/atlas-server-form.component';
import { AdminServerFormComponent } from './components/server-form/server-form.component';
import { AdminServersComponent } from './components/servers/servers.component';

const routes: Routes = [
  {
    path: '',
    component: AdminServersComponent,
  },
  {
    path: 'new',
    component: AdminServerFormComponent,
  },
  {
    path: ':id',
    component: AdminServerFormComponent,
  },
];

@NgModule({
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule.forChild(routes), UiDashboardModule, UIFormsModule],
  declarations: [AdminServersComponent, AdminServerFormComponent, ArkServerFormComponent, AtlasServerFormComponent],
})
export class AdminServersModule {}
