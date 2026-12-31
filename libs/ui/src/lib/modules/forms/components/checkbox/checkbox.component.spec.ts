import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { CheckboxComponent } from './checkbox.component';

@Component({
  imports: [ReactiveFormsModule, CheckboxComponent],
  template: `<supremegaming-checkbox [formControl]="control" label="Process game data"></supremegaming-checkbox>`,
})
class CheckboxHostComponent {
  public readonly control = new FormControl(false);
}

describe('CheckboxComponent', () => {
  let fixture: ComponentFixture<CheckboxHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckboxHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckboxHostComponent);
    fixture.detectChanges();
  });

  it('reads and writes a boolean form value', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="checkbox"]');

    expect(input.checked).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Process game data');

    input.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe(true);
  });

  it('does not expose an appearance input', () => {
    const checkbox = fixture.debugElement.children[0].componentInstance as CheckboxComponent;
    expect('appearance' in checkbox).toBe(false);
  });
});
