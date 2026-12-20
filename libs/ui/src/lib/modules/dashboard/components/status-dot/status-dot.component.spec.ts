import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatusDotComponent } from './status-dot.component';

describe('StatusDotComponent', () => {
  let fixture: ComponentFixture<StatusDotComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StatusDotComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(StatusDotComponent);
  });

  it('renders the online marker', () => {
    fixture.componentInstance.status = 'online';
    fixture.componentInstance.label = 'Host is ready';
    fixture.detectChanges();

    const dot: HTMLElement = fixture.nativeElement.querySelector('.status-dot');

    expect(dot.classList).toContain('online');
    expect(dot.getAttribute('title')).toBe('Host is ready');
  });

  it('renders the offline marker', () => {
    fixture.componentInstance.status = 'offline';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.status-dot').classList).toContain('offline');
  });

  it('renders the busy marker', () => {
    fixture.componentInstance.status = 'busy';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.status-dot').classList).toContain('busy');
  });
});
