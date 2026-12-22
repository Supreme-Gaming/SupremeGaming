import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { IncludesPipe } from './array/includes/includes.pipe';
import { FindByKeyValuePipe } from './array/find-by-key-value/find-by-key-value.pipe';
import { TimeAgoPipe } from './time-ago/time-ago.pipe';

@NgModule({
  declarations: [IncludesPipe, FindByKeyValuePipe, TimeAgoPipe],
  imports: [CommonModule],
  exports: [IncludesPipe, FindByKeyValuePipe, TimeAgoPipe],
})
export class PipesModule {}
