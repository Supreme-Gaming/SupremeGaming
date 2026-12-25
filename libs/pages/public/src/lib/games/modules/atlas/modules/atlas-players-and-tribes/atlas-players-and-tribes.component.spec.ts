import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { AtlasPlayersAndTribesComponent } from './atlas-players-and-tribes.component';

@Component({
  template: '',
  standalone: true,
})
class BlankRouteComponent {}

describe('AtlasPlayersAndTribesComponent', () => {
  let component: AtlasPlayersAndTribesComponent;
  let fixture: ComponentFixture<AtlasPlayersAndTribesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([
          { path: '', component: BlankRouteComponent },
          { path: 'pathfinders', component: BlankRouteComponent },
          { path: 'companies', component: BlankRouteComponent },
        ]),
        AtlasPlayersAndTribesComponent,
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AtlasPlayersAndTribesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders Helm tabs and keeps the Atlas explorer labels', () => {
    const text = fixture.nativeElement.textContent;

    expect(fixture.nativeElement.querySelector('[hlmTabs], [data-slot="tabs"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[hlmTabsList], [data-slot="tabs-list"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('[hlmTabsTrigger], [data-slot="tabs-trigger"]').length).toBe(3);
    expect(text).toContain('Online Players');
    expect(text).toContain('Pathfinders');
    expect(text).toContain('Companies');
    expect(fixture.nativeElement.querySelector('.tabs')).toBeNull();
    expect(fixture.nativeElement.querySelector('.tab')).toBeNull();
  });

  it('stops updating the active tab from router events after destroy', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/pathfinders');
    expect(component.activeTab).toBe('pathfinders');

    fixture.destroy();

    await router.navigateByUrl('/companies');
    expect(component.activeTab).toBe('pathfinders');
  });

  it('keeps the selected tab on the current route when keyboard focus moves', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const triggers = Array.from(
      fixture.nativeElement.querySelectorAll('[hlmTabsTrigger], [data-slot="tabs-trigger"]')
    ) as HTMLElement[];
    const tabList = fixture.nativeElement.querySelector('[hlmTabsList], [data-slot="tabs-list"]') as HTMLElement;

    triggers[0].focus();
    triggers[0].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    const arrowRight = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true });
    Object.defineProperty(arrowRight, 'keyCode', { get: () => 39 });
    tabList.dispatchEvent(arrowRight);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.activeTab).toBe('online');
    expect(router.url).toBe('/');
    expect(triggers[0].getAttribute('aria-selected')).toBe('true');
    expect(triggers[1].getAttribute('aria-selected')).toBe('false');
  });

  it('opens the focused unselected tab with Enter', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const triggers = Array.from(
      fixture.nativeElement.querySelectorAll('[hlmTabsTrigger], [data-slot="tabs-trigger"]')
    ) as HTMLElement[];
    const tabList = fixture.nativeElement.querySelector('[hlmTabsList], [data-slot="tabs-list"]') as HTMLElement;

    triggers[0].focus();
    triggers[0].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    const arrowRight = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true });
    Object.defineProperty(arrowRight, 'keyCode', { get: () => 39 });
    tabList.dispatchEvent(arrowRight);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.activeTab).toBe('online');
    expect(router.url).toBe('/');
    expect(document.activeElement).toBe(triggers[1]);

    triggers[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toBe('/pathfinders');
    expect(component.activeTab).toBe('pathfinders');
    expect(triggers[1].getAttribute('aria-selected')).toBe('true');
  });

  it('opens the focused unselected tab with Space', async () => {
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const triggers = Array.from(
      fixture.nativeElement.querySelectorAll('[hlmTabsTrigger], [data-slot="tabs-trigger"]')
    ) as HTMLElement[];
    const tabList = fixture.nativeElement.querySelector('[hlmTabsList], [data-slot="tabs-list"]') as HTMLElement;

    triggers[0].focus();
    triggers[0].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    const arrowRight = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true });
    Object.defineProperty(arrowRight, 'keyCode', { get: () => 39 });
    tabList.dispatchEvent(arrowRight);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.activeTab).toBe('online');
    expect(router.url).toBe('/');
    expect(document.activeElement).toBe(triggers[1]);

    triggers[1].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toBe('/pathfinders');
    expect(component.activeTab).toBe('pathfinders');
    expect(triggers[1].getAttribute('aria-selected')).toBe('true');
  });
});
