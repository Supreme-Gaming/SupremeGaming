import { Directive, Input, TemplateRef } from '@angular/core';

@Directive({
  selector: 'ng-template[supremegamingDataTableCell]',
  standalone: true,
})
export class DataTableCellDirective {
  @Input('supremegamingDataTableCell')
  public key = '';

  constructor(public readonly template: TemplateRef<{ $implicit: unknown; index: number }>) {}
}
