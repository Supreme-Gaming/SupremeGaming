import { NgTemplateOutlet } from '@angular/common';
import {
  AfterContentChecked,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  forwardRef,
  inject,
  Input,
  ViewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'supremegaming-select',
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NgTemplateOutlet],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectComponent),
      multi: true,
    },
  ],
})
export class SelectComponent implements ControlValueAccessor, AfterContentChecked {
  private static nextLabelId = 0;

  public readonly labelId = `supremegaming-select-${SelectComponent.nextLabelId++}`;

  @Input()
  public label = '';

  @Input()
  public disabled = false;

  @ViewChild('nativeSelect', { static: false })
  private nativeSelect?: ElementRef<HTMLSelectElement>;

  public value = '';

  public focused = false;

  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  private readonly host = inject(ElementRef<HTMLElement>);

  private onChange: (value: string) => void = () => undefined;

  private onTouched: () => void = () => undefined;

  public get floated(): boolean {
    return this.focused || this.value.length > 0;
  }

  public writeValue(value: string | null): void {
    this.value = value ?? '';
    this.syncNativeSelectValue();
    this.changeDetectorRef.markForCheck();
  }

  public registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  public registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  public setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  public ngAfterContentChecked(): void {
    this.syncNativeSelectValue();
  }

  public handleChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.value = target.value;
    this.onChange(this.value);
    this.changeDetectorRef.markForCheck();
  }

  public handleFocus(): void {
    this.focused = true;
    this.changeDetectorRef.markForCheck();
  }

  public handleBlur(): void {
    this.focused = false;
    this.onTouched();
    this.changeDetectorRef.markForCheck();
  }

  private syncNativeSelectValue(): void {
    const select = this.nativeSelect?.nativeElement ?? this.host.nativeElement.querySelector('select');

    if (!select || select.value === this.value) {
      return;
    }

    select.value = this.value;
  }
}
