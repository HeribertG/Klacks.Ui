// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Use cases of the KLARA payroll connector views. The dry run takes a whole month ("yyyy-MM"); the send sends a
 * confirmed dry run and, when the send request fails in a way that may have posted lines (server error, no answer,
 * changed figures), reads the run back from the server so the per-line state is shown instead of a bare error. The
 * absence list for the mapping editor is read with names in the active language, sorted by name.
 * @param month - Month choice "yyyy-MM"
 * @param preview - The confirmed dry run (runId and planHash must be set)
 */

import { inject, Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { DataKlaraConnectorService } from 'src/app/infrastructure/api/period-closing/data-klara-connector.service';
import { DataAbsenceService } from 'src/app/infrastructure/api/absence/data-absence.service';
import { LOCALE_PROVIDER } from 'src/app/domain/interfaces/locale-provider.interface';
import { getLocalizedValue } from 'src/app/domain/helpers/multi-language.helper';
import { IMultiLanguage } from 'src/app/domain/models/translation/multi-language.interface';
import { klaraErrorKey, klaraMonthRange, klaraSendNeedsReadBack } from 'src/app/domain/helpers/klara-connector.helper';
import { KlaraConnectorSettings } from 'src/app/domain/models/period-closing/klara/klara-connector-settings';
import { KlaraConnectorSettingsUpdate } from 'src/app/domain/models/period-closing/klara/klara-connector-settings-update';
import { KlaraConnectionTestResult } from 'src/app/domain/models/period-closing/klara/klara-connection-test-result';
import { KlaraPreview } from 'src/app/domain/models/period-closing/klara/klara-preview';
import { KlaraSendOutcome } from 'src/app/domain/models/period-closing/klara/klara-send-outcome';
import { KlaraLedgerEntry } from 'src/app/domain/models/period-closing/klara/klara-ledger-entry';
import { KlaraAbsenceOption } from 'src/app/domain/models/period-closing/klara/klara-absence-option';

const INVALID_MONTH_MESSAGE = 'Invalid KLARA month';
const PREVIEW_NOT_SENDABLE_MESSAGE = 'The KLARA dry run has no run to send';

@Injectable({ providedIn: 'root' })
export class KlaraConnectorService {
  private api = inject(DataKlaraConnectorService);
  private absenceApi = inject(DataAbsenceService);
  private locale = inject(LOCALE_PROVIDER);

  getSettings(): Observable<KlaraConnectorSettings> {
    return this.api.getSettings();
  }

  saveSettings(settings: KlaraConnectorSettingsUpdate): Observable<KlaraConnectorSettings> {
    return this.api.saveSettings(settings);
  }

  removeApiKey(): Observable<KlaraConnectorSettings> {
    return this.api.removeApiKey();
  }

  testConnection(): Observable<KlaraConnectionTestResult> {
    return this.api.testConnection();
  }

  previewMonth(month: string): Observable<KlaraPreview> {
    const range = klaraMonthRange(month);
    if (!range) {
      return throwError(() => new RangeError(`${INVALID_MONTH_MESSAGE}: ${month}`));
    }
    return this.api.preview(range);
  }

  send(preview: KlaraPreview): Observable<KlaraSendOutcome> {
    const runId = preview.runId;
    const planHash = preview.planHash;
    if (!runId || !planHash) {
      return throwError(() => new Error(PREVIEW_NOT_SENDABLE_MESSAGE));
    }

    return this.api.send({ runId, planHash, confirmed: true }).pipe(
      map((result): KlaraSendOutcome => ({ result, failureKey: null })),
      catchError((error: unknown) => {
        if (!klaraSendNeedsReadBack(error)) {
          return throwError(() => error);
        }
        const failureKey = klaraErrorKey(error);
        return this.api.getRun(runId).pipe(map((result): KlaraSendOutcome => ({ result, failureKey })));
      }),
    );
  }

  listOpenLedgerEntries(): Observable<KlaraLedgerEntry[]> {
    return this.api.listOpenLedgerEntries();
  }

  resolveLedgerEntry(entryId: string, foundInKlara: boolean, note: string): Observable<KlaraLedgerEntry> {
    return this.api.resolveLedgerEntry(entryId, { foundInKlara, note: note.trim() });
  }

  listAbsences(): Observable<KlaraAbsenceOption[]> {
    const language = this.locale.getLocale();
    return this.absenceApi.readAbsenceList().pipe(
      map((absences) =>
        (absences ?? [])
          .filter((a): a is typeof a & { id: string } => typeof a.id === 'string')
          .map((a) => ({ id: a.id, name: getLocalizedValue(a.name as IMultiLanguage | undefined, language) }))
          .sort((x, y) => x.name.localeCompare(y.name, language)),
      ),
    );
  }
}
