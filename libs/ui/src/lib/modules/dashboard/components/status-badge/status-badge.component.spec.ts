import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  let fixture: ComponentFixture<StatusBadgeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StatusBadgeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(StatusBadgeComponent);
  });

  it('renders the host ready state', () => {
    fixture.componentInstance.status = 'ready';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('ready');
    expect(fixture.nativeElement.querySelector('.status-badge').classList).toContain('ready');
  });

  it('renders the host offline state', () => {
    fixture.componentInstance.status = 'offline';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('offline');
    expect(fixture.nativeElement.querySelector('.status-badge').classList).toContain('offline');
  });
});
