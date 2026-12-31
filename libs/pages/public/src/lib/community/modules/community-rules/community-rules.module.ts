import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';



import { CommunityRulesComponent } from './community-rules.component';

const routes: Routes = [
  {
    path: '',
    component: CommunityRulesComponent,
  },
];

@NgModule({
    imports: [CommonModule, RouterModule.forChild(routes), CommunityRulesComponent],
})
export class CommunityRulesModule {}
