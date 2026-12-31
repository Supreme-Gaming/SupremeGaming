import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PlayerLookup } from '@supremegaming/common/interfaces';

import { DataTableCellDirective } from '../../../data-table/components/data-table-cell/data-table-cell.directive';
import { DataTableColumn, DataTableComponent } from '../../../data-table/components/data-table/data-table.component';

import { AbstractResourceTableComponent } from '../abstract-resource-table/abstract-resource-table.component';

@Component({
    selector: 'supremegaming-player-table',
    templateUrl: './player-table.component.html',
    styleUrls: ['./player-table.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DataTableComponent, DataTableCellDirective, DatePipe, RouterLink]
})
export class PlayerTableComponent extends AbstractResourceTableComponent<PlayerLookup> {
  @Input()
  public columnsVisible: Array<string>;

  public get tableColumns(): DataTableColumn[] {
    return (this.columnsVisible ?? []).map((key, index) => ({
      key,
      label: this.columnLabels?.[index] ?? key,
    }));
  }
}
