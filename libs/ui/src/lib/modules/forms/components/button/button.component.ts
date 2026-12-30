import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
    selector: 'supremegaming-button',
    templateUrl: './button.component.html',
    styleUrls: ['./button.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [NgTemplateOutlet, RouterLink]
})
export class ButtonComponent {
  @Input()
  public type: 'submit' | 'reset' | 'button' = 'button';

  @Input()
  public display: 'flex' | 'block' | 'inline' = 'inline';

  @Input()
  public size: 'compact' | 'medium' | 'large' = 'large';

  @Input()
  public variant: 'primary' | 'secondary' | 'hero' = 'primary';

  @Input()
  public icon = '';

  @Input()
  public disabled = false;

  @Input()
  public routerLink: string | string[] | null = null;

  @Input()
  public href: string | null = null;

  @Input()
  public target: string | null = null;

  @HostBinding('class')
  public get hostClasses(): string {
    return [this.display, this.size, `variant-${this.variant}`, this.disabled ? 'disabled' : ''].filter(Boolean).join(' ');
  }
}
