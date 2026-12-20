import { Component, Input } from '@angular/core';

@Component({
  selector: 'supremegaming-resource-card',
  templateUrl: './resource-card.component.html',
  styleUrls: ['./resource-card.component.scss'],
})
export class ResourceCardComponent {
  @Input()
  public title = '';
}
