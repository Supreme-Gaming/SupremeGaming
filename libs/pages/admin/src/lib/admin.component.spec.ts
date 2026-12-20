import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { UiDashboardModule } from '@supremegaming/ui';

import { AdminComponent } from './admin.component';

describe('AdminComponent', () => {
  let fixture: ComponentFixture<AdminComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, UiDashboardModule],
      declarations: [AdminComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();
  });

  it('groups Hosts and Servers under Infrastructure with icons', () => {
    const text = fixture.nativeElement.textContent;
    const icons = Array.from(fixture.nativeElement.querySelectorAll('.material-icons')).map(
      (icon: HTMLElement) => icon.textContent?.trim()
    );

    expect(text).toContain('Infrastructure');
    expect(text).toContain('Hosts');
    expect(text).toContain('Servers');
    expect(text).not.toContain('Game Hosts');
    expect(text).not.toContain('Game Servers');
    expect(icons).toEqual(['dns', 'sports_esports']);
    expect(fixture.nativeElement.querySelector('.admin-toc a')).toBeNull();
  });
});
