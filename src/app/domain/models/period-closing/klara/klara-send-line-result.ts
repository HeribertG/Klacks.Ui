// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraLedgerState } from './klara-ledger-state';
import { KlaraQuantityUnit } from './klara-quantity-unit';
import { KlaraSendLineOutcome } from './klara-send-line-outcome';

/**
 * Outcome of one line of a KLARA send run (backend KlaraSendLineResultDto). ledgerState is null when nothing was posted.
 */
export interface KlaraSendLineResult {
  clientId: string;
  clientName: string;
  month: string;
  klaraCode: string;
  unit: KlaraQuantityUnit;
  quantity: number;
  outcome: KlaraSendLineOutcome;
  ledgerEntryId: string | null;
  ledgerState: KlaraLedgerState | null;
  httpStatus: number | null;
  klaraErrorUuid: string | null;
  message: string | null;
  remark: string | null;
}
