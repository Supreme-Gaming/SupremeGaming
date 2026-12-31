import {
  AfterContentChecked,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  forwardRef,
  Input,
  ViewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'supremegaming-select',
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectComponent),
      multi: true,
    },
  ],
  host: {
    '[class.admin]': 'appearance === "admin"',
  },
})
export class SelectComponent implements ControlValueAccessor, AfterContentChecked {
  @Input()
  public label = '';

  @Input()
  public disabled = false;

  @Input()
  public appearance: 'public' | 'admin' = 'public';

  @ViewChild('nativeSelect', { static: true })
  private nativeSelect?: ElementRef<HTMLSelectElement>;

  public value = '';

  private onChange: (value: string) => void = () => undefined;

  private onTouched: () => void = () => undefined;

  public writeValue(value: string | null): void {
    this.value = value ?? '';
    this.syncNativeSelectValue();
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
  }

  public handleBlur(): void {
    this.onTouched();
  }

  private syncNativeSelectValue(): void {
    const select = this.nativeSelect?.nativeElement;

    if (!select || select.value === this.value) {
      return;
    }

    select.value = this.value;
  }
}
