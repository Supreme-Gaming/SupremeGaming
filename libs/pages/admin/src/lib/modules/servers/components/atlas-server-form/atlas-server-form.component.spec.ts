import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';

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

function hostSelect(root: HTMLElement): HTMLSelectElement {
  const field = root.querySelector('[formcontrolname="host"]') as HTMLElement;
  return (field.matches('select') ? field : field.querySelector('select')) as HTMLSelectElement;
}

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

    expect((fixture.nativeElement.querySelector('[formcontrolname="port"]') as HTMLInputElement).value).toBe('57500');
    expect((fixture.nativeElement.querySelector('[formcontrolname="mapName"]') as HTMLInputElement).value).toBe('A1');
    expect((fixture.nativeElement.querySelector('[formcontrolname="clusterKey"]') as HTMLInputElement).value).toBe(
      '258456753159469'
    );
    expect((fixture.nativeElement.querySelector('[formcontrolname="atlasRedisHost"]') as HTMLInputElement).value).toBe(
      '10.0.0.111'
    );
    expect(hostSelect(fixture.nativeElement).value).toBe('');
    expect((fixture.nativeElement.querySelector('[formcontrolname="rconport"]') as HTMLInputElement).value).toBe('');
    expect((fixture.nativeElement.querySelector('[formcontrolname="rconpass"]') as HTMLInputElement).value).toBe('');
    expect((fixture.nativeElement.querySelector('[formcontrolname="rconpass"]') as HTMLInputElement).type).toBe(
      'password'
    );
    expect(fixture.nativeElement.querySelector('[hlmField], [data-slot="field"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('hlm-native-select, [data-slot="native-select"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('hlm-checkbox, [data-slot="checkbox"]')).not.toBeNull();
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

  it('enables edit Save when the write-only RCON password is left blank', () => {
    fixture.componentRef.setInput('server', {
      id: 'server-1',
      host: '507f191e810c19729de860ea',
      port: 57500,
      rconport: 27020,
      game: 'atlas',
      rconpass: 'secret',
      mapName: 'A1',
      clusterKey: '258456753159469',
      shouldProcess: false,
      atlasRedisHost: '10.0.0.111',
      atlasRedisPort: 6379,
    });
    fixture.detectChanges();

    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect((fixture.nativeElement.querySelector('[formcontrolname="rconpass"]') as HTMLInputElement).value).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain('secret');
    expect(submit.disabled).toBe(false);
  });

  it('omits a blank RCON password from the edit submit payload', () => {
    const submitted = jest.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    fixture.componentRef.setInput('server', {
      id: 'server-1',
      host: '507f191e810c19729de860ea',
      port: 57500,
      rconport: 27020,
      game: 'atlas',
      rconpass: 'secret',
      mapName: 'A1',
      clusterKey: '258456753159469',
      shouldProcess: false,
      atlasRedisHost: '10.0.0.111',
      atlasRedisPort: 6379,
    });
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(submitted).toHaveBeenCalledTimes(1);
    expect(submitted.mock.calls[0][0]).not.toHaveProperty('rconpass');
  });

  it('sends a new RCON password from the edit form', () => {
    const submitted = jest.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    fixture.componentRef.setInput('server', {
      id: 'server-1',
      host: '507f191e810c19729de860ea',
      port: 57500,
      rconport: 27020,
      game: 'atlas',
      rconpass: 'secret',
      mapName: 'A1',
      clusterKey: '258456753159469',
      shouldProcess: false,
      atlasRedisHost: '10.0.0.111',
      atlasRedisPort: 6379,
    });
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({ rconpass: 'next-secret' });
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(submitted).toHaveBeenCalledWith(expect.objectContaining({ rconpass: 'next-secret' }));
  });

  it('keeps create submit disabled until the RCON password is present', () => {
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({
      host: '507f191e810c19729de860ea',
      port: 57500,
      rconport: 27020,
    });
    fixture.detectChanges();

    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect(submit.disabled).toBe(true);
  });
});
