import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { ConnectorRecord } from '@supremegaming/common/interfaces';
import { ConnectorsService } from '@supremegaming/data-access';

import { AdminConnectorsComponent } from './connectors.component';

describe('AdminConnectorsComponent', () => {
  let fixture: ComponentFixture<AdminConnectorsComponent>;
  let component: AdminConnectorsComponent;
  let connectorsService: { list: jest.Mock; remove: jest.Mock };

  const asaRecord: ConnectorRecord = {
    key: 'asa-donations',
    type: 'mariadb',
    host: 'db.internal',
    port: 3306,
    username: 'shop',
    database: 'asa_shop',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  };

  beforeEach(async () => {
    connectorsService = {
      list: jest.fn(() => of([asaRecord])),
      remove: jest.fn(() => of(undefined)),
    };

    jest.spyOn(window, 'confirm').mockReturnValue(true);

    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule, AdminConnectorsComponent],
      providers: [{ provide: ConnectorsService, useValue: connectorsService }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminConnectorsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders ASE, Atlas, and ASA slots', () => {
    expect(fixture.nativeElement.textContent).toContain('ASE');
    expect(fixture.nativeElement.textContent).toContain('Atlas');
    expect(fixture.nativeElement.textContent).toContain('ASA');
  });

  it('renders each slot in a Helm card without domain chrome', () => {
    const cards = fixture.nativeElement.querySelectorAll('[hlmCard], hlm-card');

    expect(cards.length).toBe(3);
    expect(fixture.nativeElement.querySelector('supremegaming-resource-card')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-metric-stat')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-button')).toBeNull();
    expect(fixture.nativeElement.querySelector('.connector-slot')).toBeNull();
    expect(fixture.nativeElement.querySelector('supremegaming-status-dot')).toBeNull();
    expect(cards[0].querySelector('h3')?.textContent).toContain('ASE');
    expect(fixture.nativeElement.querySelector('button[hlmBtn]')).toBeTruthy();
  });

  it('shows empty-slot copy for unconfigured games', () => {
    expect(fixture.nativeElement.textContent).toContain('No MariaDB shop connection is stored for this game.');
  });

  it('deletes a connector', () => {
    component.remove('asa-donations');
    expect(connectorsService.remove).toHaveBeenCalledWith('asa-donations');
  });

  it('asks for confirmation before deleting a connector', () => {
    (window.confirm as jest.Mock).mockReturnValue(false);

    component.remove('asa-donations');

    expect(window.confirm).toHaveBeenCalled();
    expect(connectorsService.remove).not.toHaveBeenCalled();
  });

  it('shows the API error when delete fails', () => {
    connectorsService.remove.mockReturnValue(
      throwError(() => ({ error: { message: 'Donation connector asa-donations was not found' } }))
    );

    component.remove('asa-donations');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Donation connector asa-donations was not found');
    expect(fixture.nativeElement.querySelector('hlm-alert, [hlmAlert], [data-slot="alert"]')).toBeTruthy();
  });

  it('shows stored connection details for a configured slot', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('db.internal');
    expect(text).toContain('3306');
    expect(text).toContain('asa_shop');
  });

  it('opens the form for a slot', () => {
    const router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);

    component.configure('ase-donations');

    expect(router.navigate).toHaveBeenCalledWith(['/admin/connectors', 'ase-donations']);
  });
});
