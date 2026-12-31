import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogComponent } from './dialog.component';

@Component({
  template: `
    <supremegaming-dialog title="Import game servers" (closed)="closed = true">
      <p>Dialog body</p>
    </supremegaming-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
class HostComponent {
  public closed = false;
}

describe('DialogComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DialogComponent],
      declarations: [HostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('renders the title and projected body', () => {
    expect(fixture.nativeElement.textContent).toContain('Import game servers');
    expect(fixture.nativeElement.textContent).toContain('Dialog body');
  });

  it('emits closed when the close button is clicked', () => {
    fixture.nativeElement.querySelector('[data-dialog-close]').click();
    fixture.detectChanges();

    expect(fixture.componentInstance.closed).toBe(true);
  });

  it('uses a Material close icon for the close button', () => {
    const closeButton: HTMLButtonElement = fixture.nativeElement.querySelector('[data-dialog-close]');

    expect(closeButton.getAttribute('aria-label')).toBe('Close');
    expect(closeButton.textContent?.trim()).toBe('close');
    expect(closeButton.querySelector('.material-icons')).not.toBeNull();
  });
});
