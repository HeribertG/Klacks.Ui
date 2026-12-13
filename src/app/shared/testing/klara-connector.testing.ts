// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Builders for KLARA connector wire objects used by the specs of the KLARA domain service and card sections.
 * @param overrides - Fields replacing the defaults of the built object
 */

import { KlaraPreview } from 'src/app/domain/models/period-closing/klara/klara-preview';
import { KlaraPreviewLine } from 'src/app/domain/models/period-closing/klara/klara-preview-line';
import { KlaraSendResult } from 'src/app/domain/models/period-closing/klara/klara-send-result';
import { KlaraSendLineResult } from 'src/app/domain/models/period-closing/klara/klara-send-line-result';
import { KlaraLedgerEntry } from 'src/app/domain/models/period-closing/klara/klara-ledger-entry';
import { KlaraConnectorSettings } from 'src/app/domain/models/period-closing/klara/klara-connector-settings';
import { KlaraQuantityUnit } from 'src/app/domain/models/period-closing/klara/klara-quantity-unit';
import { KlaraLineBlockReason } from 'src/app/domain/models/period-closing/klara/klara-line-block-reason';
import { KlaraSendRunState } from 'src/app/domain/models/period-closing/klara/klara-send-run-state';
import { KlaraSendLineOutcome } from 'src/app/domain/models/period-closing/klara/klara-send-line-outcome';
import { KlaraLedgerState } from 'src/app/domain/models/period-closing/klara/klara-ledger-state';

export const KLARA_TEST_RUN_ID = 'run-1';
export const KLARA_TEST_PLAN_HASH = 'hash-1';

export function klaraPreviewLine(overrides: Partial<KlaraPreviewLine> = {}): KlaraPreviewLine {
  return {
    clientId: 'client-1',
    idNumber: 17,
    clientName: 'Doe, Jane',
    month: '2026-11-01',
    klaraCode: '1005',
    unit: KlaraQuantityUnit.Hours,
    quantity: 160,
    sources: 'base',
    contentHash: 'line-hash',
    klaraEmployeeId: 4,
    klaraEmployeeName: 'Jane Doe',
    klaraContractId: 8,
    klaraPayslipId: 12,
    blockReason: KlaraLineBlockReason.None,
    blockDetail: null,
    csvListAlreadyExported: false,
    ...overrides,
  };
}

export function klaraPreview(overrides: Partial<KlaraPreview> = {}): KlaraPreview {
  return {
    runId: KLARA_TEST_RUN_ID,
    planHash: KLARA_TEST_PLAN_HASH,
    fromDate: '2026-11-01',
    untilDate: '2026-11-30',
    expiresAt: null,
    isComplete: true,
    blockers: [],
    blockerTotal: 0,
    lines: [klaraPreviewLine()],
    personCount: 1,
    sendableLineCount: 1,
    blockedLineCount: 0,
    canSend: true,
    payslipMayBeCreatedByDryRun: true,
    supplementCsvFormat: 'klara-ch',
    ...overrides,
  };
}

export function klaraSendLineResult(overrides: Partial<KlaraSendLineResult> = {}): KlaraSendLineResult {
  return {
    clientId: 'client-1',
    clientName: 'Doe, Jane',
    month: '2026-11-01',
    klaraCode: '1005',
    unit: KlaraQuantityUnit.Hours,
    quantity: 160,
    outcome: KlaraSendLineOutcome.Sent,
    ledgerEntryId: 'ledger-1',
    ledgerState: KlaraLedgerState.Sent,
    httpStatus: 200,
    klaraErrorUuid: null,
    message: null,
    remark: 'Klacks run-1',
    ...overrides,
  };
}

export function klaraSendResult(overrides: Partial<KlaraSendResult> = {}): KlaraSendResult {
  return {
    runId: KLARA_TEST_RUN_ID,
    state: KlaraSendRunState.Completed,
    fromDate: '2026-11-01',
    untilDate: '2026-11-30',
    sentCount: 1,
    rejectedCount: 0,
    uncertainCount: 0,
    notAttemptedCount: 0,
    abortReason: null,
    lines: [klaraSendLineResult()],
    ...overrides,
  };
}

export function klaraLedgerEntry(overrides: Partial<KlaraLedgerEntry> = {}): KlaraLedgerEntry {
  return {
    id: 'ledger-1',
    runId: KLARA_TEST_RUN_ID,
    clientId: 'client-1',
    clientName: 'Doe, Jane',
    month: '2026-11-01',
    klaraCode: '1005',
    unit: KlaraQuantityUnit.Hours,
    quantity: 160,
    state: KlaraLedgerState.Uncertain,
    httpStatus: null,
    klaraErrorMessage: null,
    remark: 'Klacks run-1',
    attemptedAt: '2026-12-01T08:00:00Z',
    sentBy: 'admin',
    isResolvable: true,
    ...overrides,
  };
}

export function klaraSettings(overrides: Partial<KlaraConnectorSettings> = {}): KlaraConnectorSettings {
  return {
    apiKeySet: false,
    employeeNumberField: null,
    mapping: { baseHours: null, surchargeHours: null, absences: {} },
    baseUrl: 'https://api.klara.ch',
    ...overrides,
  };
}
