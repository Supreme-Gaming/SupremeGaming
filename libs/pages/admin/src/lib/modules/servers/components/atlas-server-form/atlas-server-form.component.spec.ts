import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { AtlasImportDraft } from '../../atlas-grid-import';
import { AtlasServerFormComponent } from './atlas-server-form.component';

function nativeField(root: HTMLElement, name: string): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  const host = root.querySelector(`[formcontrolname="${name}"]`);
  const native = host?.querySelector('input, select, textarea') as
    | HTMLInputElement
    | HTMLSelectElement
    | HTMLTextAreaElement
    | null;

  if (!native) {
    throw new Error(`Missing native control for ${name}`);
  }

  return native;
}

function fieldValue(root: HTMLElement, name: string): string {
  return nativeField(root, name).value;
}

const draft: AtlasImportDraft = {
  game: 'atlas',
  port: 57500,
  mapName: 'A1',
  clusterKey: '258456753159469',
  shouldProcess: false,
  atlasRedisHost: '10.0.0.111',
  atlasRedisPort: 6379,
  atlasRedisPassword: 'redis-secret',
};

describe('AtlasServerFormComponent', () => {
  let fixture: ComponentFixture<AtlasServerFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, ReactiveFormsModule, AtlasServerFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AtlasServerFormComponent);
    fixture.componentInstance.hosts = [{ id: '507f191e810c19729de860ea', hostname: 'box-1' }];
  });

  it('prefills import draft fields and leaves host and RCON empty', () => {
    fixture.componentRef.setInput('draft', draft);
    fixture.detectChanges();

    expect(fieldValue(fixture.nativeElement, 'port')).toBe('57500');
    expect(fieldValue(fixture.nativeElement, 'mapName')).toBe('A1');
    expect(fieldValue(fixture.nativeElement, 'clusterKey')).toBe('258456753159469');
    expect(fieldValue(fixture.nativeElement, 'atlasRedisHost')).toBe('10.0.0.111');
    expect(fieldValue(fixture.nativeElement, 'host')).toBe('');
    expect(fieldValue(fixture.nativeElement, 'rconport')).toBe('');
    expect(fieldValue(fixture.nativeElement, 'rconpass')).toBe('');
  });

  it('hides Create and Cancel when hideActions is set', () => {
    fixture.componentRef.setInput('hideActions', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.form-actions')).toBeNull();
  });

  it('keeps edited draft fields when hosts or disabled change', () => {
    fixture.componentRef.setInput('draft', draft);
    fixture.detectChanges();

    const mapName = nativeField(fixture.nativeElement, 'mapName') as HTMLInputElement;
    mapName.value = 'Z9';
    mapName.dispatchEvent(new Event('input'));
    fixture.componentInstance.form.patchValue({ mapName: 'Z9' });

    fixture.componentRef.setInput('hosts', [
      { id: '507f191e810c19729de860ea', hostname: 'box-1' },
      { id: '507f191e810c19729de860eb', hostname: 'box-2' },
    ]);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    fixture.componentRef.setInput('disabled', false);
    fixture.detectChanges();

    expect(fieldValue(fixture.nativeElement, 'mapName')).toBe('Z9');
    expect(fixture.componentInstance.form.get('mapName')?.value).toBe('Z9');
  });
});
