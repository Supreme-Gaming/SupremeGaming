import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { ButtonComponent } from './components/button/button.component';

@NgModule({
  imports: [CommonModule, RouterModule],
  declarations: [ButtonComponent],
  exports: [ButtonComponent],
})
export class UIFormsModule {}
