// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Clears an open KLARA ledger row after the administrator checked the payslip in KLARA (backend
 * KlaraResolveLedgerRequest). foundInKlara true keeps the line blocked; false frees it for a new send.
 */
export interface KlaraResolveLedgerRequest {
  foundInKlara: boolean;
  note: string;
}
