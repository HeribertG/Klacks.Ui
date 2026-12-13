// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * State of a KLARA send-ledger row (backend KlaraLedgerState).
 */
export enum KlaraLedgerState {
  Pending = 0,
  Sent = 1,
  Rejected = 2,
  Uncertain = 3,
  ResolvedSent = 4,
  ResolvedNotSent = 5,
}
