import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { SectionNavComponent, SectionNavSection } from './section-nav.component';

@Component({
  template: '',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
class BlankRouteComponent {}

describe('SectionNavComponent', () => {
  let fixture: ComponentFixture<SectionNavComponent>;
  let router: Router;

  const sections: SectionNavSection[] = [
    {
      heading: 'Infrastructure',
      items: [
        { label: 'Hosts', icon: 'dns', routerLink: '/admin/hosts' },
        { label: 'Servers', icon: 'sports_esports', routerLink: '/admin/servers' },
      ],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        CommonModule,
        RouterTestingModule.withRoutes([
          { path: 'admin/hosts', component: BlankRouteComponent },
          { path: 'admin/servers', component: BlankRouteComponent },
          { path: 'admin/servers/new', component: BlankRouteComponent },
          { path: 'admin/servers/:id', component: BlankRouteComponent },
        ]),
        SectionNavComponent,
      ],
      declarations: [BlankRouteComponent],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(SectionNavComponent);
    fixture.componentInstance.sections = sections;
  });

  it('renders the section heading, icons, and labels', () => {
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    const icons = Array.from(fixture.nativeElement.querySelectorAll('.material-icons')).map((icon: HTMLElement) =>
      icon.textContent?.trim()
    );

    expect(text).toContain('Infrastructure');
    expect(text).toContain('Hosts');
    expect(text).toContain('Servers');
    expect(icons).toEqual(['dns', 'sports_esports']);
  });

  it('marks Hosts active on the hosts route', async () => {
    fixture.detectChanges();
    await router.navigateByUrl('/admin/hosts');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const active: HTMLAnchorElement = fixture.nativeElement.querySelector('a.active');

    expect(active).not.toBeNull();
    expect(active.textContent).toContain('Hosts');
    expect(active.textContent).not.toContain('Servers');
  });

  it('keeps Servers active on nested create and edit routes', async () => {
    fixture.detectChanges();
    await router.navigateByUrl('/admin/servers/new');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a.active').textContent).toContain('Servers');

    await router.navigateByUrl('/admin/servers/server-1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a.active').textContent).toContain('Servers');
  });
});
