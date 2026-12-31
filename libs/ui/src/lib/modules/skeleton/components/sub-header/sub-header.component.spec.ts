import { join } from 'path';

import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';

import { SubHeaderComponent } from './sub-header.component';

@Component({
  imports: [SubHeaderComponent],
  template: `
    <supremegaming-sub-header>
      <div class="left-content">
        <a href="/donate">Donate</a>
        <a href="/donate/info">Donation System</a>
      </div>
    </supremegaming-sub-header>
  `,
})
class SubHeaderHostComponent {}

describe('SubHeaderComponent', () => {
  let fixture: ComponentFixture<SubHeaderHostComponent>;
  let styleElement: HTMLStyleElement;
  let compiledCss: string;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubHeaderHostComponent],
    }).compileComponents();

    const compiled = compile(join(__dirname, 'sub-header.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    compiledCss = compiled.css;
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);

    fixture = TestBed.createComponent(SubHeaderHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('projects the section links into the sub-header navigation', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Donate');
    expect(text).toContain('Donation System');
    expect(fixture.nativeElement.querySelector('nav.sub-header')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.left-content a').length).toBe(2);
  });

  it('clears the 1140 column margin on the column that wraps the sub-header', () => {
    const compiled = compile(join(__dirname, '../../../../../../../scss/_1140.scss'));

    expect(compiled.css).toMatch(
      /\.container12\s+\.column12:has\(>\s*supremegaming-sub-header\)\s*\{[^}]*margin-bottom:\s*0/
    );
  });

  it('draws a halo outline around the sub-header', () => {
    const subHeader: HTMLElement = fixture.nativeElement.querySelector('nav.sub-header');
    const styles = getComputedStyle(subHeader);

    expect(['0px', 'none', '']).toContain(styles.borderTopWidth);
    expect(compiledCss).toMatch(/\.sub-header\s*\{[^}]*outline:\s*1px solid #262626/);
    expect(compiledCss).toMatch(/\.sub-header\s*\{[^}]*outline-offset:\s*1px/);
  });
});
