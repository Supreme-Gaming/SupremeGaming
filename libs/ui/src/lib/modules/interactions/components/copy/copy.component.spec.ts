import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CopyComponent } from './copy.component';

describe('CopyComponent', () => {
  let component: CopyComponent;
  let fixture: ComponentFixture<CopyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CopyComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CopyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the copy control for the given text', () => {
    component.text = 'play.supremegaming.gg';
    fixture.detectChanges();

    const copyButton: HTMLElement = fixture.nativeElement.querySelector('.copy-button');

    expect(copyButton).not.toBeNull();
    expect(copyButton.getAttribute('title')).toBe('Copy to clipboard');
  });
});
