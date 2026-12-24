import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';




import { AdminHostsComponent } from './hosts.component';

const routes: Routes = [
  {
    path: '',
    component: AdminHostsComponent,
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), AdminHostsComponent],
})
export class AdminHostsModule {}
