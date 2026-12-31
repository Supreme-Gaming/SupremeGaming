import { ChangeDetectionStrategy, Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'supremegaming-checkbox',
  templateUrl: './checkbox.component.html',
  styleUrls: ['./checkbox.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CheckboxComponent),
      multi: true,
    },
  ],
  host: {
    '[class.admin]': 'appearance === "admin"',
  },
})
export class CheckboxComponent implements ControlValueAccessor {
  @Input()
  public label = '';

  @Input()
  public disabled = false;

  @Input()
  public appearance: 'public' | 'admin' = 'public';

  public value = false;

  private onChange: (value: boolean) => void = () => undefined;

  private onTouched: () => void = () => undefined;

  public writeValue(value: boolean | null): void {
    this.value = Boolean(value);
  }

  public registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  public registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  public setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  public handleChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value = target.checked;
    this.onChange(this.value);
  }

  public handleBlur(): void {
    this.onTouched();
  }
}
