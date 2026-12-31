import { join } from 'path';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';

import { CopyComponent } from './copy.component';

describe('CopyComponent', () => {
  let component: CopyComponent;
  let fixture: ComponentFixture<CopyComponent>;
  let styleElement: HTMLStyleElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CopyComponent],
    }).compileComponents();

    const compiled = compile(join(__dirname, 'copy.component.scss'), {
      loadPaths: [join(__dirname, '../../../../../../../..')],
    });
    styleElement = document.createElement('style');
    styleElement.textContent = compiled.css;
    document.head.appendChild(styleElement);
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CopyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    styleElement.remove();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the muted grey utility color for the copy icon', () => {
    const copyButton: HTMLElement = fixture.nativeElement.querySelector('.copy-button');

    expect(normalizeColor(getComputedStyle(copyButton).color)).toBe('rgb(179, 179, 178)');
  });
});

function normalizeColor(value: string): string {
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);

    return `rgb(${red}, ${green}, ${blue})`;
  }

  return value;
}
