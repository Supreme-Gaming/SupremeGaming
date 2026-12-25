import { TestBed } from '@angular/core/testing';

import { HelmSampleComponent } from './helm-sample.component';

describe('HelmSampleComponent', () => {
  it('renders the Helm sample heading and open-dialog button', async () => {
    await TestBed.configureTestingModule({
      imports: [HelmSampleComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(HelmSampleComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Helm sample');
    expect(text).toContain('Open dialog');
  });
});
