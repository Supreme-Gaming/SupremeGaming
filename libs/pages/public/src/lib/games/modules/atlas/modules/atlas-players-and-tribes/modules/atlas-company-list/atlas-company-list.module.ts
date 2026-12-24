import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { AtlasCompanyListComponent } from './atlas-company-list.component';

const routes: Routes = [
  {
    path: '',
    component: AtlasCompanyListComponent,
    data: { reuse: true },
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), AtlasCompanyListComponent],
})
export class AtlasCompanyListModule {}
