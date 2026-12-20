import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { UiDashboardModule } from '@supremegaming/ui';

import { ArkServerFormComponent } from './ark-server-form.component';
import { AtlasServerFormComponent } from './atlas-server-form.component';
import { AdminServersComponent } from './servers.component';

const routes: Routes = [
  {
    path: '',
    component: AdminServersComponent,
  },
];

@NgModule({
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule.forChild(routes), UiDashboardModule],
  declarations: [AdminServersComponent, ArkServerFormComponent, AtlasServerFormComponent],
})
export class AdminServersModule {}
