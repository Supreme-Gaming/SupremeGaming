import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostBinding,
  HostListener,
  Input,
  inject,
} from '@angular/core';

@Component({
  selector: 'supremegaming-card-group-header',
  templateUrl: './card-group-header.component.html',
  styleUrls: ['./card-group-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class CardGroupHeaderComponent {
  @Input()
  public title = '';

  @HostBinding('class.stuck')
  public stuck = false;

  private readonly host = inject(ElementRef<HTMLElement>);

  constructor() {
    afterNextRender(() => {
      this.updateStuck();
    });
  }

  @HostListener('window:scroll')
  @HostListener('window:resize')
  public updateStuck(): void {
    this.stuck = this.host.nativeElement.getBoundingClientRect().top <= 16;
  }
}
