import { join } from 'path';

import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';

import { StatusDotComponent } from '../status-dot/status-dot.component';
import { ResourceCardComponent } from './resource-card.component';

@Component({
  template: `
    <supremegaming-resource-card title="box-1">
      <supremegaming-status-dot status="online" label="Host is ready"></supremegaming-status-dot>
      <span class="metrics">8 GB free</span>
    </supremegaming-resource-card>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
class ResourceCardHostComponent {}

describe('ResourceCardComponent', () => {
  let fixture: ComponentFixture<ResourceCardHostComponent>;
  let styleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResourceCardComponent, StatusDotComponent],
      declarations: [ResourceCardHostComponent],
    }).compileComponents();

    const compiled = compile(join(__dirname, 'resource-card.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css.replace(/:host/g, 'supremegaming-resource-card');
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(ResourceCardHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('renders the card title and projected content', () => {
    expect(fixture.nativeElement.textContent).toContain('box-1');
    expect(fixture.nativeElement.textContent).toContain('8 GB free');
  });

  it('keeps the status dot beside the title in the header', () => {
    const header: HTMLElement = fixture.nativeElement.querySelector('.resource-card-header');
    const title: HTMLElement = header.querySelector('h3');
    const statusDot: HTMLElement = header.querySelector('supremegaming-status-dot');
    const styles = getComputedStyle(header);

    expect(title.nextElementSibling).toBe(statusDot);
    expect(styles.justifyContent).not.toBe('space-between');
  });

  it('uses a rounded clipped panel', () => {
    const card: HTMLElement = fixture.nativeElement.querySelector('.resource-card');
    const host: HTMLElement = fixture.nativeElement.querySelector('supremegaming-resource-card');
    const styles = getComputedStyle(card);

    expect(getComputedStyle(host).display).toBe('block');
    expect(styles.borderRadius).toBe('0.45rem');
    expect(styles.overflow).toBe('hidden');
  });
});
