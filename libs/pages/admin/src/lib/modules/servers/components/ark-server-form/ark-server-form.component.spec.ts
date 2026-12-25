import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { ArkServerFormComponent } from './ark-server-form.component';

describe('ArkServerFormComponent', () => {
  let fixture: ComponentFixture<ArkServerFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, ReactiveFormsModule, ArkServerFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ArkServerFormComponent);
    fixture.componentInstance.hosts = [{ id: '507f191e810c19729de860ea', hostname: 'box-1' }];
    fixture.detectChanges();
  });

  it('renders host, port, rcon, map, and submit on Helm fields', () => {
    expect(fixture.nativeElement.querySelector('[formcontrolname="host"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="port"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="rconport"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="rconpass"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[formcontrolname="mapName"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('button[type="submit"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[hlmField], [data-slot="field"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('input[hlmInput], [data-slot="input"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('hlm-native-select, [data-slot="native-select"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('hlm-checkbox, [data-slot="checkbox"]')).not.toBeNull();
    expect((fixture.nativeElement.querySelector('[formcontrolname="rconpass"]') as HTMLInputElement).type).toBe(
      'password'
    );
    expect(fixture.nativeElement.querySelector('supremegaming-button')).toBeNull();
  });

  it('keeps submit disabled until required values are present', () => {
    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect(submit.disabled).toBe(true);
  });

  it('leaves the stored RCON password out of the edit form', () => {
    fixture.componentRef.setInput('server', {
      id: 'server-1',
      host: '507f191e810c19729de860ea',
      port: 7777,
      rconport: 27020,
      game: 'ark-ascended',
      rconpass: 'secret',
      mapName: 'TheIsland_WP',
      shouldProcess: true,
      serverDirectory: '/opt/ark',
    });
    fixture.detectChanges();

    const rconpass: HTMLInputElement = fixture.nativeElement.querySelector('[formcontrolname="rconpass"]');

    expect(rconpass.type).toBe('password');
    expect(rconpass.value).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain('secret');
    expect((fixture.nativeElement.querySelector('[formcontrolname="serverDirectory"]') as HTMLInputElement).value).toBe(
      '/opt/ark'
    );
  });

  it('enables edit Save when the write-only RCON password is left blank', () => {
    fixture.componentRef.setInput('server', {
      id: 'server-1',
      host: '507f191e810c19729de860ea',
      port: 7777,
      rconport: 27020,
      game: 'ark-ascended',
      rconpass: 'secret',
      mapName: 'TheIsland_WP',
      shouldProcess: true,
      serverDirectory: '/opt/ark',
    });
    fixture.detectChanges();

    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');

    expect((fixture.nativeElement.querySelector('[formcontrolname="rconpass"]') as HTMLInputElement).value).toBe('');
    expect(submit.disabled).toBe(false);
  });

  it('omits a blank RCON password from the edit submit payload', () => {
    const submitted = jest.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    fixture.componentRef.setInput('server', {
      id: 'server-1',
      host: '507f191e810c19729de860ea',
      port: 7777,
      rconport: 27020,
      game: 'ark-ascended',
      rconpass: 'secret',
      mapName: 'TheIsland_WP',
      shouldProcess: true,
      serverDirectory: '/opt/ark',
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
      port: 7777,
      rconport: 27020,
      game: 'ark-ascended',
      rconpass: 'secret',
      mapName: 'TheIsland_WP',
      shouldProcess: true,
      serverDirectory: '/opt/ark',
    });
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({ rconpass: 'next-secret' });
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button[type="submit"]').click();

    expect(submitted).toHaveBeenCalledWith(expect.objectContaining({ rconpass: 'next-secret' }));
  });
});
