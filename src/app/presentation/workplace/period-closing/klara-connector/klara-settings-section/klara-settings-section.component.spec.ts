// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { KlaraSettingsSectionComponent } from './klara-settings-section.component';
import { KlaraConnectorService } from 'src/app/domain/services/period-closing/klara-connector.service';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { ModalService } from 'src/app/presentation/modal/modal.service';
import { KlaraEmployeeNumberField } from 'src/app/domain/models/period-closing/klara/klara-employee-number-field';
import { KlaraQuantityUnit } from 'src/app/domain/models/period-closing/klara/klara-quantity-unit';
import { KlaraConnectorSettings } from 'src/app/domain/models/period-closing/klara/klara-connector-settings';
import { klaraSettings } from 'src/app/shared/testing/klara-connector.testing';

describe('KlaraSettingsSectionComponent', () => {
  let fixture: ComponentFixture<KlaraSettingsSectionComponent>;
  let component: KlaraSettingsSectionComponent;
  let klara: {
    listAbsences: ReturnType<typeof vi.fn>;
    saveSettings: ReturnType<typeof vi.fn>;
    removeApiKey: ReturnType<typeof vi.fn>;
    testConnection: ReturnType<typeof vi.fn>;
  };
  let toast: { showError: ReturnType<typeof vi.fn>; showSuccess: ReturnType<typeof vi.fn> };
  let modal: { openModal: ReturnType<typeof vi.fn> };

  const stored = klaraSettings({
    apiKeySet: true,
    employeeNumberField: KlaraEmployeeNumberField.PersonnelNumber,
    mapping: {
      baseHours: { code: '1005', unit: KlaraQuantityUnit.Hours },
      surchargeHours: null,
      absences: {
        holiday: { code: '2000', unit: KlaraQuantityUnit.Days },
        retired: { code: '2100', unit: KlaraQuantityUnit.Days },
      },
    },
  });

  const create = (settings: KlaraConnectorSettings): void => {
    fixture = TestBed.createComponent(KlaraSettingsSectionComponent);
    fixture.componentRef.setInput('settings', settings);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(() => {
    klara = {
      listAbsences: vi.fn().mockReturnValue(of([{ id: 'holiday', name: 'Urlaub' }])),
      saveSettings: vi.fn().mockReturnValue(of(stored)),
      removeApiKey: vi.fn().mockReturnValue(of(klaraSettings())),
      testConnection: vi.fn(),
    };
    toast = { showError: vi.fn(), showSuccess: vi.fn() };
    modal = { openModal: vi.fn() };
    TestBed.configureTestingModule({
      imports: [KlaraSettingsSectionComponent, TranslateModule.forRoot()],
      providers: [
        { provide: KlaraConnectorService, useValue: klara },
        { provide: ToastShowService, useValue: toast },
        { provide: ModalService, useValue: modal },
      ],
    });
  });

  it('never shows the stored key, only that one is set', () => {
    create(stored);

    expect(component.apiKeyInput()).toBe('');
    expect(fixture.nativeElement.textContent).toContain('klara.settings.apiKey.set');
  });

  it('builds a row for worked hours, surcharges and each absence', () => {
    create(stored);

    expect(component.rows().map((r) => r.key)).toEqual(['base', 'surcharge', 'holiday']);
    expect(component.rows()[2].code).toBe('2000');
  });

  it('keeps the stored key when the key field stays empty, and keeps unseen absence codes', () => {
    create(stored);
    component.setRowCode('surcharge', ' 1010 ');

    component.save();

    const update = klara.saveSettings.mock.calls[0][0];
    expect(update.apiKey).toBeNull();
    expect(update.employeeNumberField).toBe(KlaraEmployeeNumberField.PersonnelNumber);
    expect(update.mapping.surchargeHours).toEqual({ code: '1010', unit: KlaraQuantityUnit.Hours });
    expect(update.mapping.absences).toEqual({
      holiday: { code: '2000', unit: KlaraQuantityUnit.Days },
      retired: { code: '2100', unit: KlaraQuantityUnit.Days },
    });
    expect(component.apiKeyInput()).toBe('');
  });

  it('refuses to save without a number field', () => {
    create(klaraSettings());

    component.save();

    expect(klara.saveSettings).not.toHaveBeenCalled();
    expect(toast.showError).toHaveBeenCalledWith('klara.settings.error.numberFieldRequired');
  });

  it('refuses a code entered with two units', () => {
    create(stored);
    component.setRowCode('surcharge', '1005');
    component.setRowUnit('surcharge', String(KlaraQuantityUnit.Days));

    component.save();

    expect(klara.saveSettings).not.toHaveBeenCalled();
    expect(toast.showError).toHaveBeenCalledWith('klara.settings.error.conflictingUnit');
  });

  it('removes the key only after the confirmation', () => {
    create(stored);
    const changed = vi.fn();
    component.settingsChanged.subscribe(changed);

    component.requestKeyRemoval();
    expect(klara.removeApiKey).not.toHaveBeenCalled();

    (modal.openModal.mock.calls[0][0] as { onConfirm: () => void }).onConfirm();
    expect(klara.removeApiKey).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenCalledWith(klaraSettings());
  });

  it('shows the result of the connection test', () => {
    klara.testConnection.mockReturnValue(of({ succeeded: true, httpStatus: 200, employeeCount: 12, message: null }));
    create(stored);

    component.testConnection();
    fixture.detectChanges();

    expect(component.testResult()?.succeeded).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('klara.settings.test.succeeded');
  });
});
