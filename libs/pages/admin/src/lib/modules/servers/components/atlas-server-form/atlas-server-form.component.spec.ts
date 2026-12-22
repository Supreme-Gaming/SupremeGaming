import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { UIFormsModule } from '@supremegaming/ui';

import { AtlasImportDraft } from '../../atlas-grid-import';
import { AtlasServerFormComponent } from './atlas-server-form.component';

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
      imports: [CommonModule, ReactiveFormsModule, UIFormsModule],
      declarations: [AtlasServerFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AtlasServerFormComponent);
    fixture.componentInstance.hosts = [{ id: '507f191e810c19729de860ea', hostname: 'box-1' }];
  });

  it('prefills import draft fields and leaves host and RCON empty', () => {
    fixture.componentRef.setInput('draft', draft);
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('[formcontrolname="port"]') as HTMLInputElement).value).toBe('57500');
    expect((fixture.nativeElement.querySelector('[formcontrolname="mapName"]') as HTMLInputElement).value).toBe('A1');
    expect((fixture.nativeElement.querySelector('[formcontrolname="clusterKey"]') as HTMLInputElement).value).toBe(
      '258456753159469'
    );
    expect((fixture.nativeElement.querySelector('[formcontrolname="atlasRedisHost"]') as HTMLInputElement).value).toBe(
      '10.0.0.111'
    );
    expect((fixture.nativeElement.querySelector('[formcontrolname="host"]') as HTMLSelectElement).value).toBe('');
    expect((fixture.nativeElement.querySelector('[formcontrolname="rconport"]') as HTMLInputElement).value).toBe('');
    expect((fixture.nativeElement.querySelector('[formcontrolname="rconpass"]') as HTMLInputElement).value).toBe('');
  });

  it('hides Create and Cancel when hideActions is set', () => {
    fixture.componentRef.setInput('hideActions', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.form-actions')).toBeNull();
  });

  it('keeps edited draft fields when hosts or disabled change', () => {
    fixture.componentRef.setInput('draft', draft);
    fixture.detectChanges();

    const mapName = fixture.nativeElement.querySelector('[formcontrolname="mapName"]') as HTMLInputElement;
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

    expect((fixture.nativeElement.querySelector('[formcontrolname="mapName"]') as HTMLInputElement).value).toBe('Z9');
    expect(fixture.componentInstance.form.get('mapName')?.value).toBe('Z9');
  });
});
