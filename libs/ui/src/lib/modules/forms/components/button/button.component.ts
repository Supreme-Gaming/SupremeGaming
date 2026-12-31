import { Component, HostBinding, Input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
    selector: 'supremegaming-button',
    templateUrl: './button.component.html',
    styleUrls: ['./button.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink]
})
export class ButtonComponent {
  @Input()
  public type: 'submit' | 'reset' | 'button' = 'button';

  @Input()
  public display: 'flex' | 'block' | 'inline' = 'inline';

  @Input()
  public size: 'compact' | 'medium' | 'large' = 'large';

  @Input()
  public variant: 'primary' | 'secondary' = 'primary';

  @Input()
  public icon = '';

  @Input()
  public disabled = false;

  @Input()
  public routerLink: string | string[] | null = null;

  @HostBinding('class')
  public get hostClasses(): string {
    return [this.display, this.size, this.variant, this.disabled ? 'disabled' : ''].filter(Boolean).join(' ');
  }
}
