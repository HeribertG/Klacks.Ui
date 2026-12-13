// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * State of a KLARA send run (backend KlaraSendRunState).
 */
export enum KlaraSendRunState {
  Previewed = 0,
  Sending = 1,
  Completed = 2,
  Partial = 3,
  Aborted = 4,
}
