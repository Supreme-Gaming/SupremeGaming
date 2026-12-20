import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UsageBarComponent } from './usage-bar.component';

describe('UsageBarComponent', () => {
  let fixture: ComponentFixture<UsageBarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [UsageBarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(UsageBarComponent);
  });

  it('renders used capacity and the caption', () => {
    fixture.componentInstance.label = 'RAM';
    fixture.componentInstance.usedPercent = 50;
    fixture.componentInstance.caption = '8.0 GB free / 16.0 GB';
    fixture.detectChanges();

    const fill: HTMLElement = fixture.nativeElement.querySelector('.usage-bar-fill');

    expect(fixture.nativeElement.textContent).toContain('RAM');
    expect(fixture.nativeElement.textContent).toContain('8.0 GB free / 16.0 GB');
    expect(fill.style.width).toBe('50%');
  });
});
