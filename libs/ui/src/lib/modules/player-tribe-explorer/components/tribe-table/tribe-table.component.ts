import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TribeLookup } from '@supremegaming/common/interfaces';

import { DataTableCellDirective } from '../../../data-table/components/data-table-cell/data-table-cell.directive';
import { DataTableColumn, DataTableComponent } from '../../../data-table/components/data-table/data-table.component';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
    selector: 'supremegaming-tribe-table',
    templateUrl: './tribe-table.component.html',
    styleUrls: ['./tribe-table.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DataTableComponent, DataTableCellDirective, RouterLink]
})
export class TribeTableComponent extends AbstractResourceTableComponent<TribeLookup> {
  public get tableColumns(): DataTableColumn[] {
    return (this.columnsVisible ?? []).map((key, index) => ({
      key,
      label: this.columnLabels?.[index] ?? key,
    }));
  }
}
