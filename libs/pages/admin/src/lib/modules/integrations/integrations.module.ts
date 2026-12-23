import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { UiDashboardModule, UIFormsModule } from '@supremegaming/ui';

import { AdminIntegrationFormComponent } from './components/integration-form/integration-form.component';
import { AdminIntegrationsComponent } from './components/integrations/integrations.component';
import { IntegrationsManageGuard } from './integrations-manage.guard';

const routes: Routes = [
  {
    path: '',
    canActivate: [IntegrationsManageGuard],
    component: AdminIntegrationsComponent,
  },
  {
    path: ':key',
    canActivate: [IntegrationsManageGuard],
    component: AdminIntegrationFormComponent,
  },
];

@NgModule({
  imports: [CommonModule, ReactiveFormsModule, RouterModule.forChild(routes), UiDashboardModule, UIFormsModule],
  declarations: [AdminIntegrationsComponent, AdminIntegrationFormComponent],
})
export class AdminIntegrationsModule {}
