import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  forwardRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { ControlValueAccessor, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { InputComponent } from '../input/input.component';

export interface ComboboxOption {
  value: string;
  label: string;
}

@Component({
  selector: 'supremegaming-combobox',
  templateUrl: './combobox.component.html',
  styleUrls: ['./combobox.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ReactiveFormsModule, InputComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ComboboxComponent),
      multi: true,
    },
  ],
  host: {
    '[class.admin]': 'appearance === "admin"',
  },
})
export class ComboboxComponent implements ControlValueAccessor, OnChanges, OnInit, OnDestroy {
  @Input()
  public placeholder = '';

  @Input()
  public disabled = false;

  @Input()
  public appearance: 'public' | 'admin' = 'public';

  @Input()
  public options: ComboboxOption[] = [];

  @Output()
  public optionSelected = new EventEmitter<string>();

  public readonly innerControl = new FormControl('', { nonNullable: true });

  public panelOpen = false;

  public highlightedIndex = 0;

  private onChange: (value: string) => void = () => undefined;

  private onTouched: () => void = () => undefined;

  private innerSub?: Subscription;

  constructor(private readonly host: ElementRef<HTMLElement>) {}

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes['options']) {
      this.clampHighlightedIndex();
    }
  }

  public ngOnInit(): void {
    this.innerSub = this.innerControl.valueChanges.subscribe((value) => {
      this.onChange(value);
      this.openPanelIfFocused();
    });
  }

  public ngOnDestroy(): void {
    this.innerSub?.unsubscribe();
  }

  public writeValue(value: string | null): void {
    this.innerControl.setValue(value ?? '', { emitEvent: false });
  }

  public registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  public registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  public setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;

    if (isDisabled) {
      this.innerControl.disable({ emitEvent: false });
      return;
    }

    this.innerControl.enable({ emitEvent: false });
  }

  public openPanel(): void {
    this.panelOpen = true;
    this.highlightedIndex = 0;
  }

  public closePanel(): void {
    this.panelOpen = false;
    this.onTouched();
  }

  public handleFocusIn(event: FocusEvent): void {
    const target = event.target as Node | null;
    const host = event.currentTarget as HTMLElement;
    const panel = host.querySelector('.panel');

    if (panel && target && panel.contains(target)) {
      return;
    }

    this.openPanel();
  }

  public handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    const host = event.currentTarget as HTMLElement;

    if (next && host.contains(next)) {
      return;
    }

    if (!next && host.contains(document.activeElement)) {
      return;
    }

    this.closePanel();
  }

  public handlePanelMouseDown(event: MouseEvent): void {
    event.preventDefault();
  }

  public handleOptionMouseDown(event: MouseEvent, option: ComboboxOption): void {
    event.preventDefault();
    this.selectOption(option);
  }

  public selectOption(option: ComboboxOption): void {
    this.optionSelected.emit(option.value);
    this.closePanel();
  }

  public handleKeydown(event: KeyboardEvent): void {
    if (!this.panelOpen || this.options.length === 0) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.highlightedIndex = (this.highlightedIndex + 1) % this.options.length;
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.highlightedIndex = (this.highlightedIndex - 1 + this.options.length) % this.options.length;
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const option = this.options[this.highlightedIndex];

      if (!option) {
        return;
      }

      this.selectOption(option);
    }
  }

  private openPanelIfFocused(): void {
    const active = document.activeElement;

    if (active && this.host.nativeElement.contains(active)) {
      this.openPanel();
    }
  }

  private clampHighlightedIndex(): void {
    if (this.options.length === 0) {
      this.highlightedIndex = 0;
      return;
    }

    if (this.highlightedIndex >= this.options.length) {
      this.highlightedIndex = this.options.length - 1;
    }
  }
}
