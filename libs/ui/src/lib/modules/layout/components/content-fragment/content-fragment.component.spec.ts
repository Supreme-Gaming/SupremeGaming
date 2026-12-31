import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContentFragmentComponent } from './content-fragment.component';

describe('ContentFragmentComponent', () => {
  let fixture: ComponentFixture<ContentFragmentComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContentFragmentComponent, HttpClientTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(ContentFragmentComponent);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('renders fetched markdown headings and body copy', () => {
    fixture.componentInstance.url = 'https://example.test/rules.md';
    fixture.detectChanges();

    http.expectOne('https://example.test/rules.md').flush('# Global Rules\n\nKeep chat civil.');
    fixture.detectChanges();

    const fragment = fixture.nativeElement as HTMLElement;

    expect(fragment.querySelector('h1')?.textContent).toContain('Global Rules');
    expect(fragment.textContent).toContain('Keep chat civil.');
  });

  it('places rendered markdown in a prose container', () => {
    fixture.componentInstance.url = 'https://example.test/rules.md';
    fixture.detectChanges();

    http.expectOne('https://example.test/rules.md').flush('# Global Rules\n\nKeep chat civil.');
    fixture.detectChanges();

    const prose = fixture.nativeElement.querySelector('.prose') as HTMLElement | null;

    expect(prose).toBeTruthy();
    expect(prose?.querySelector('h1')?.textContent).toContain('Global Rules');
    expect(prose?.textContent).toContain('Keep chat civil.');
  });
});
