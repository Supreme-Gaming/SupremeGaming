import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { ButtonComponent } from '../../../forms/components/button/button.component';

@Component({
  selector: 'supremegaming-hero',
  imports: [ButtonComponent],
  templateUrl: './hero.component.html',
  styleUrls: ['./hero.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class HeroComponent {
  @Input()
  public headingLine1 = '';

  @Input()
  public headingLine2 = '';

  @Input()
  public body = '';

  @Input()
  public imageSrc = '';

  @Input()
  public imageAlt = '';

  @Input()
  public imageTag = '';

  @Input()
  public imageCtaLabel = '';

  @Input()
  public imageCtaLink: string | string[] = '/';
}
