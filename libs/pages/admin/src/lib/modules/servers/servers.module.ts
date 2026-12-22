import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { CdkAccordionModule } from '@angular/cdk/accordion';

import { UiDashboardModule, UiDialogModule, UIFormsModule } from '@supremegaming/ui';

import { ArkServerFormComponent } from './components/ark-server-form/ark-server-form.component';
import { AtlasServerFormComponent } from './components/atlas-server-form/atlas-server-form.component';
import { AdminGameTypeSelectComponent } from './components/game-type-select/game-type-select.component';
import { ServerImportDialogComponent } from './components/server-import-dialog/server-import-dialog.component';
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
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes),
    UiDashboardModule,
    UiDialogModule,
    UIFormsModule,
    CdkAccordionModule,
  ],
  declarations: [
    AdminServersComponent,
    AdminServerFormComponent,
    ArkServerFormComponent,
    AtlasServerFormComponent,
    AdminGameTypeSelectComponent,
    ServerImportDialogComponent,
  ],
})
export class AdminServersModule {}
