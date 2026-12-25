import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { HelmSampleComponent } from './helm-sample/helm-sample.component';

const routes: Routes = [
  {
    path: '',
    component: HelmSampleComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes), HelmSampleComponent],
  exports: [RouterModule],
})
export class HelmSampleModule {}
