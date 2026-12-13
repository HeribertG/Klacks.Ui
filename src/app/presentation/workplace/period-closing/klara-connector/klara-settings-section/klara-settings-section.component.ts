// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * KLARA connector settings: the write-only API key (only "set" or "not set" is shown; an empty field keeps the stored
 * key, removing needs a confirmation), the KLARA number field matched with the Klacks staff number (must be chosen),
 * the mapping of worked hours, surcharge hours and every absence to a KLARA code with its unit, and the connection
 * test, which only reads KLARA's employee list. A code declared with two units is refused before saving. Saving waits
 * until the absence list was answered; a stored absence target the list does not show (absence removed, list not
 * loaded) is kept unchanged.
 * @param settings - The stored settings as the server returned them
 * @param settingsChanged - Emits the settings the server returned after a save or a key removal
 */

import { ChangeDetectionStrategy, Component, OnInit, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { ModalService } from 'src/app/presentation/modal/modal.service';
import { ModalType } from 'src/app/presentation/modal/modal-type.enum';
import { KlaraConnectorService } from 'src/app/domain/services/period-closing/klara-connector.service';
import { KlaraConnectorSettings } from 'src/app/domain/models/period-closing/klara/klara-connector-settings';
import { KlaraConnectionTestResult } from 'src/app/domain/models/period-closing/klara/klara-connection-test-result';
import { KlaraEmployeeNumberField } from 'src/app/domain/models/period-closing/klara/klara-employee-number-field';
import { KlaraQuantityUnit } from 'src/app/domain/models/period-closing/klara/klara-quantity-unit';
import { KlaraWageTypeMapping } from 'src/app/domain/models/period-closing/klara/klara-wage-type-mapping';
import { KlaraWageTypeTarget } from 'src/app/domain/models/period-closing/klara/klara-wage-type-target';
import { KlaraAbsenceOption } from 'src/app/domain/models/period-closing/klara/klara-absence-option';
import { KLARA_CODE_MAX_LENGTH } from 'src/app/domain/constants/klara-connector.constants';
import { klaraConflictingUnitCode, klaraErrorKey } from 'src/app/domain/helpers/klara-connector.helper';
import { klaraUnitKey } from '../klara-connector-labels';
import { KlaraMappingRow } from './klara-mapping-row';

const BASE_ROW_KEY = 'base';
const SURCHARGE_ROW_KEY = 'surcharge';

@Component({
  selector: 'app-klara-settings-section',
  templateUrl: './klara-settings-section.component.html',
  styleUrls: ['./klara-settings-section.component.scss'],
  standalone: true,
  imports: [FormsModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KlaraSettingsSectionComponent implements OnInit {
  private klara = inject(KlaraConnectorService);
  private toast = inject(ToastShowService);
  private translate = inject(TranslateService);
  private modal = inject(ModalService);

  public settings = input.required<KlaraConnectorSettings>();
  public settingsChanged = output<KlaraConnectorSettings>();

  public readonly numberFields = [KlaraEmployeeNumberField.EmployeeNumber, KlaraEmployeeNumberField.PersonnelNumber];
  public readonly units = [KlaraQuantityUnit.Hours, KlaraQuantityUnit.Days];
  public readonly codeMaxLength = KLARA_CODE_MAX_LENGTH;

  public apiKeyInput = signal<string>('');
  public numberField = signal<KlaraEmployeeNumberField | null>(null);
  public rows = signal<KlaraMappingRow[]>([]);
  public absences = signal<KlaraAbsenceOption[]>([]);
  public absencesFailed = signal<boolean>(false);
  public absencesAnswered = signal<boolean>(false);
  public busy = signal<boolean>(false);
  public testResult = signal<KlaraConnectionTestResult | null>(null);

  constructor() {
    effect(() => {
      const settings = this.settings();
      this.numberField.set(settings.employeeNumberField);
      this.rows.set(this.buildRows(settings.mapping, this.absences()));
    });
  }

  ngOnInit(): void {
    this.klara.listAbsences().subscribe({
      next: (absences) => {
        this.absences.set(absences);
        this.absencesAnswered.set(true);
      },
      error: () => {
        this.absencesFailed.set(true);
        this.absencesAnswered.set(true);
      },
    });
  }

  numberFieldKey(field: KlaraEmployeeNumberField): string {
    return field === KlaraEmployeeNumberField.EmployeeNumber
      ? 'klara.settings.numberField.employeeNumber'
      : 'klara.settings.numberField.personnelNumber';
  }

  unitKey(unit: KlaraQuantityUnit): string {
    return klaraUnitKey(unit);
  }

  setNumberField(value: string): void {
    const parsed = Number(value);
    this.numberField.set(this.numberFields.includes(parsed) ? (parsed as KlaraEmployeeNumberField) : null);
  }

  setRowCode(key: string, code: string): void {
    this.rows.update((rows) => rows.map((row) => (row.key === key ? { ...row, code } : row)));
  }

  setRowUnit(key: string, unit: string): void {
    const parsed = Number(unit) === KlaraQuantityUnit.Days ? KlaraQuantityUnit.Days : KlaraQuantityUnit.Hours;
    this.rows.update((rows) => rows.map((row) => (row.key === key ? { ...row, unit: parsed } : row)));
  }

  save(): void {
    const numberField = this.numberField();
    if (numberField === null) {
      this.toast.showError(this.translate.instant('klara.settings.error.numberFieldRequired'));
      return;
    }

    const mapping = this.toMapping(this.rows());
    const conflicting = klaraConflictingUnitCode(mapping);
    if (conflicting !== null) {
      this.toast.showError(this.translate.instant('klara.settings.error.conflictingUnit', { code: conflicting }));
      return;
    }

    const apiKey = this.apiKeyInput().trim();
    this.busy.set(true);
    this.klara.saveSettings({ apiKey: apiKey.length > 0 ? apiKey : null, employeeNumberField: numberField, mapping }).subscribe({
      next: (settings) => {
        this.apiKeyInput.set('');
        this.busy.set(false);
        this.settingsChanged.emit(settings);
        this.toast.showSuccess(this.translate.instant('klara.settings.saved'), '');
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  requestKeyRemoval(): void {
    this.modal.openModal({
      type: ModalType.Confirmation,
      title: this.translate.instant('klara.settings.apiKey.removeConfirmTitle'),
      message: this.translate.instant('klara.settings.apiKey.removeConfirmBody'),
      confirmText: this.translate.instant('klara.settings.apiKey.remove'),
      cancelText: this.translate.instant('klara.action.cancel'),
      onConfirm: () => this.removeKey(),
    });
  }

  testConnection(): void {
    this.testResult.set(null);
    this.busy.set(true);
    this.klara.testConnection().subscribe({
      next: (result) => {
        this.testResult.set(result);
        this.busy.set(false);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private removeKey(): void {
    this.busy.set(true);
    this.klara.removeApiKey().subscribe({
      next: (settings) => {
        this.busy.set(false);
        this.testResult.set(null);
        this.settingsChanged.emit(settings);
        this.toast.showSuccess(this.translate.instant('klara.settings.apiKey.removed'), '');
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.toast.showError(this.translate.instant(klaraErrorKey(error)));
  }

  private buildRows(mapping: KlaraWageTypeMapping, absences: KlaraAbsenceOption[]): KlaraMappingRow[] {
    const row = (key: string, labelKey: string | null, label: string, target: KlaraWageTypeTarget | null | undefined) => ({
      key,
      labelKey,
      label,
      code: target?.code ?? '',
      unit: target?.unit ?? KlaraQuantityUnit.Hours,
    });
    return [
      row(BASE_ROW_KEY, 'klara.settings.mapping.baseHours', '', mapping.baseHours),
      row(SURCHARGE_ROW_KEY, 'klara.settings.mapping.surchargeHours', '', mapping.surchargeHours),
      ...absences.map((absence) => row(absence.id, null, absence.name, mapping.absences[absence.id])),
    ];
  }

  private toMapping(rows: KlaraMappingRow[]): KlaraWageTypeMapping {
    const target = (row: KlaraMappingRow | undefined): KlaraWageTypeTarget | null =>
      row && row.code.trim().length > 0 ? { code: row.code.trim(), unit: row.unit } : null;
    const shown = new Set(rows.map((r) => r.key));
    const absences: Record<string, KlaraWageTypeTarget> = Object.fromEntries(
      Object.entries(this.settings().mapping.absences).filter(([id]) => !shown.has(id)),
    );
    for (const row of rows.filter((r) => r.key !== BASE_ROW_KEY && r.key !== SURCHARGE_ROW_KEY)) {
      const mapped = target(row);
      if (mapped) {
        absences[row.key] = mapped;
      }
    }
    return {
      baseHours: target(rows.find((r) => r.key === BASE_ROW_KEY)),
      surchargeHours: target(rows.find((r) => r.key === SURCHARGE_ROW_KEY)),
      absences,
    };
  }
}
