import { ChangeDetectionStrategy, Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'supremegaming-input',
  templateUrl: './input.component.html',
  styleUrls: ['./input.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true,
    },
  ],
})
export class InputComponent implements ControlValueAccessor {
  private static nextLabelId = 0;

  public readonly labelId = `supremegaming-input-${InputComponent.nextLabelId++}`;

  @Input()
  public type: 'text' | 'password' | 'number' | 'textarea' = 'text';

  @Input()
  public placeholder = '';

  @Input()
  public label = '';

  @Input()
  public disabled = false;

  @Input()
  public autofocus = false;

  @Input()
  public autocomplete = '';

  public value = '';

  public focused = false;

  private onChange: (value: string) => void = () => undefined;

  private onTouched: () => void = () => undefined;

  public get floated(): boolean {
    return this.focused || this.value.length > 0;
  }

  public writeValue(value: string | number | null): void {
    this.value = value == null ? '' : String(value);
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

  public handleInput(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    this.value = target.value;
    this.onChange(this.value);
  }

  public handleFocus(): void {
    this.focused = true;
  }

  public handleBlur(): void {
    this.focused = false;
    this.onTouched();
  }
}
