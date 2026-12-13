// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraLedgerState } from './klara-ledger-state';
import { KlaraQuantityUnit } from './klara-quantity-unit';

/**
 * A KLARA send-ledger row whose outcome is unknown (backend KlaraLedgerEntryDto). isResolvable is true for uncertain
 * rows and for pending rows of an interrupted send.
 */
export interface KlaraLedgerEntry {
  id: string;
  runId: string;
  clientId: string;
  clientName: string;
  month: string;
  klaraCode: string;
  unit: KlaraQuantityUnit;
  quantity: number;
  state: KlaraLedgerState;
  httpStatus: number | null;
  klaraErrorMessage: string | null;
  remark: string;
  attemptedAt: string;
  sentBy: string;
  isResolvable: boolean;
}
