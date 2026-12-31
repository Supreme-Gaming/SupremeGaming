import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { CommunitySupportComponent } from './community-support.component';

const routes: Routes = [
  {
    path: '',
    component: CommunitySupportComponent,
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), CommunitySupportComponent],
})
export class CommunitySupportModule {}
