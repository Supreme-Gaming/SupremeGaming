import { DialogModule } from '@angular/cdk/dialog';
import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';

import { DialogComponent } from './components/dialog/dialog.component';

@NgModule({
  imports: [CommonModule, DialogModule],
  declarations: [DialogComponent],
  exports: [DialogComponent, DialogModule],
})
export class UiDialogModule {}
