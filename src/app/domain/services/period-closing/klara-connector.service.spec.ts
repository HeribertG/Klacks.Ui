// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { KlaraConnectorService } from './klara-connector.service';
import { DataKlaraConnectorService } from 'src/app/infrastructure/api/period-closing/data-klara-connector.service';
import { DataAbsenceService } from 'src/app/infrastructure/api/absence/data-absence.service';
import { LOCALE_PROVIDER } from 'src/app/domain/interfaces/locale-provider.interface';
import { KLARA_CONNECTOR_ERROR_CODES } from 'src/app/domain/models/period-closing/klara/klara-connector-error-codes';
import { KlaraSendLineOutcome } from 'src/app/domain/models/period-closing/klara/klara-send-line-outcome';
import { KlaraSendRunState } from 'src/app/domain/models/period-closing/klara/klara-send-run-state';
import { calendarDateKey } from 'src/app/domain/helpers/calendar-date.helper';
import {
  KLARA_TEST_PLAN_HASH,
  KLARA_TEST_RUN_ID,
  klaraPreview,
  klaraSendLineResult,
  klaraSendResult,
} from 'src/app/shared/testing/klara-connector.testing';

describe('KlaraConnectorService', () => {
  let service: KlaraConnectorService;
  let api: {
    preview: ReturnType<typeof vi.fn>;
    send: ReturnType<typeof vi.fn>;
    getRun: ReturnType<typeof vi.fn>;
    resolveLedgerEntry: ReturnType<typeof vi.fn>;
  };
  let absenceApi: { readAbsenceList: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { preview: vi.fn(), send: vi.fn(), getRun: vi.fn(), resolveLedgerEntry: vi.fn() };
    absenceApi = { readAbsenceList: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: DataKlaraConnectorService, useValue: api },
        { provide: DataAbsenceService, useValue: absenceApi },
        { provide: LOCALE_PROVIDER, useValue: { getLocale: () => 'de' } },
      ],
    });
    service = TestBed.inject(KlaraConnectorService);
  });

  it('asks for the dry run of the whole chosen month', async () => {
    api.preview.mockReturnValue(of(klaraPreview()));

    await firstValueFrom(service.previewMonth('2026-11'));

    const request = api.preview.mock.calls[0][0];
    expect(calendarDateKey(request.fromDate)).toBe('2026-11-01');
    expect(calendarDateKey(request.untilDate)).toBe('2026-11-30');
  });

  it('never calls the server for a malformed month', async () => {
    await expect(firstValueFrom(service.previewMonth('11/2026'))).rejects.toBeInstanceOf(RangeError);
    expect(api.preview).not.toHaveBeenCalled();
  });

  it('confirms exactly the run and plan of the dry run', async () => {
    api.send.mockReturnValue(of(klaraSendResult()));

    const outcome = await firstValueFrom(service.send(klaraPreview()));

    expect(api.send).toHaveBeenCalledWith({ runId: KLARA_TEST_RUN_ID, planHash: KLARA_TEST_PLAN_HASH, confirmed: true });
    expect(outcome.failureKey).toBeNull();
    expect(api.getRun).not.toHaveBeenCalled();
  });

  it('refuses to send a dry run without a run', async () => {
    await expect(firstValueFrom(service.send(klaraPreview({ runId: null })))).rejects.toBeInstanceOf(Error);
    expect(api.send).not.toHaveBeenCalled();
  });

  it('reads the run back after a failure that may have posted lines', async () => {
    api.send.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const readBack = klaraSendResult({
      state: KlaraSendRunState.Sending,
      sentCount: 0,
      uncertainCount: 1,
      lines: [klaraSendLineResult({ outcome: KlaraSendLineOutcome.Uncertain })],
    });
    api.getRun.mockReturnValue(of(readBack));

    const outcome = await firstValueFrom(service.send(klaraPreview()));

    expect(api.getRun).toHaveBeenCalledWith(KLARA_TEST_RUN_ID);
    expect(outcome.result).toBe(readBack);
    expect(outcome.failureKey).toBe('klara.error.unreachable');
  });

  it('passes a refusal before posting through without reading back', async () => {
    const refusal = new HttpErrorResponse({ status: 409, error: { errorCode: KLARA_CONNECTOR_ERROR_CODES.previewExpired } });
    api.send.mockReturnValue(throwError(() => refusal));

    await expect(firstValueFrom(service.send(klaraPreview()))).rejects.toBe(refusal);
    expect(api.getRun).not.toHaveBeenCalled();
  });

  it('trims the resolution note', async () => {
    api.resolveLedgerEntry.mockReturnValue(of({}));

    await firstValueFrom(service.resolveLedgerEntry('ledger-1', false, '  checked payslip  '));

    expect(api.resolveLedgerEntry).toHaveBeenCalledWith('ledger-1', { foundInKlara: false, note: 'checked payslip' });
  });

  it('lists absences by their name in the active language, sorted', async () => {
    absenceApi.readAbsenceList.mockReturnValue(
      of([
        { id: 'b', name: { de: 'Urlaub', en: 'Holiday' } },
        { id: 'a', name: { de: 'Krankheit', en: 'Sickness' } },
        { name: { de: 'Ohne Id' } },
      ]),
    );

    const options = await firstValueFrom(service.listAbsences());

    expect(options).toEqual([
      { id: 'a', name: 'Krankheit' },
      { id: 'b', name: 'Urlaub' },
    ]);
  });
});
