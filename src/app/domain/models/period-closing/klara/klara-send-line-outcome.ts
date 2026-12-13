// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * What happened to one planned line of a KLARA send run (backend KlaraSendLineOutcome).
 */
export enum KlaraSendLineOutcome {
  Sent = 0,
  Rejected = 1,
  Uncertain = 2,
  SkippedBeforeSend = 3,
  AlreadyInLedger = 4,
  NotAttempted = 5,
}
