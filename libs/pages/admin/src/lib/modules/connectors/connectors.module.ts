import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { UiDashboardModule, UIFormsModule } from '@supremegaming/ui';

import { AdminConnectorFormComponent } from './components/connector-form/connector-form.component';
import { AdminConnectorsComponent } from './components/connectors/connectors.component';
import { ConnectorsManageGuard } from './guards/connectors-manage.guard';

const routes: Routes = [
  {
    path: '',
    canActivate: [ConnectorsManageGuard],
    component: AdminConnectorsComponent,
  },
  {
    path: ':key',
    canActivate: [ConnectorsManageGuard],
    component: AdminConnectorFormComponent,
  },
];

@NgModule({
  imports: [CommonModule, ReactiveFormsModule, RouterModule.forChild(routes), UiDashboardModule, UIFormsModule],
  declarations: [AdminConnectorsComponent, AdminConnectorFormComponent],
})
export class AdminConnectorsModule {}
