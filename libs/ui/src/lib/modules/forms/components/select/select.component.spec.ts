import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { SelectComponent } from './select.component';

@Component({
  imports: [ReactiveFormsModule, SelectComponent],
  template: `
    <supremegaming-select [formControl]="control" label="Host">
      <option value="">Select a host</option>
      <option value="box-1">box-1</option>
    </supremegaming-select>
  `,
})
class SelectHostComponent {
  public readonly control = new FormControl('box-1');
}

@Component({
  imports: [ReactiveFormsModule, SelectComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <supremegaming-select [formControl]="control" label="Host">
      <option value="">Select a host</option>
      @for (host of hosts; track host) {
        <option [value]="host">{{ host }}</option>
      }
    </supremegaming-select>
  `,
})
class AsyncSelectHostComponent {
  public readonly control = new FormControl('');
  public hosts: string[] = [];
}

function accessibleName(control: HTMLElement): string {
  const labelledBy = control.getAttribute('aria-labelledby');

  if (labelledBy) {
    return labelledBy
      .split(/\s+/)
      .map((id) => control.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
      .join(' ')
      .trim();
  }

  return control.getAttribute('aria-label') ?? '';
}

describe('SelectComponent', () => {
  let fixture: ComponentFixture<SelectHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectHostComponent);
    fixture.detectChanges();
  });

  it('reads and writes a form value', () => {
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');

    expect(select.value).toBe('box-1');
    expect(fixture.nativeElement.textContent).toContain('Host');
    expect(fixture.nativeElement.textContent).toContain('box-1');

    select.value = '';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe('');
  });

  it('keeps the displayed selection when matching options arrive later', async () => {
    await TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [AsyncSelectHostComponent],
    }).compileComponents();

    const asyncFixture = TestBed.createComponent(AsyncSelectHostComponent);
    asyncFixture.detectChanges();

    asyncFixture.componentInstance.control.setValue('box-1');
    asyncFixture.detectChanges();

    const select: HTMLSelectElement = asyncFixture.nativeElement.querySelector('select');
    expect(select.value).toBe('');

    asyncFixture.componentInstance.hosts = ['box-1'];
    asyncFixture.detectChanges();

    expect(select.options.length).toBe(2);
    expect(select.value).toBe('box-1');
    expect(asyncFixture.componentInstance.control.value).toBe('box-1');
  });

  it('renders the label in a legend and floats it when a value is selected', () => {
    const legend: HTMLLegendElement = fixture.nativeElement.querySelector('legend');
    const fieldset: HTMLFieldSetElement = fixture.nativeElement.querySelector('fieldset');

    expect(legend.textContent).toContain('Host');
    expect(fieldset.classList.contains('floated')).toBe(true);
  });

  it('does not float the label on empty focus', () => {
    fixture.componentInstance.control.setValue('');
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    const fieldset: HTMLFieldSetElement = fixture.nativeElement.querySelector('fieldset');

    expect(fieldset.classList.contains('floated')).toBe(false);

    select.dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    expect(fieldset.classList.contains('floated')).toBe(false);
  });

  it('returns the label when the selection is cleared', () => {
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    const fieldset: HTMLFieldSetElement = fixture.nativeElement.querySelector('fieldset');

    select.value = '';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fieldset.classList.contains('floated')).toBe(false);
  });

  it('names a labeled select with its label', () => {
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect(accessibleName(select)).toBe('Host');
  });

  it('leaves an unlabeled select without a legend', () => {
    const hostFixture = TestBed.createComponent(SelectComponent);
    hostFixture.detectChanges();

    expect(hostFixture.nativeElement.querySelector('legend')).toBeNull();
    expect(hostFixture.nativeElement.querySelector('select')).not.toBeNull();
  });
});
