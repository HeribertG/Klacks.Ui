// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraSendLineResult } from './klara-send-line-result';
import { KlaraSendRunState } from './klara-send-run-state';

/**
 * Result of a KLARA send run, either from the send itself or read back from the server (backend KlaraSendResultDto).
 * abortReason is null when the run was read back.
 */
export interface KlaraSendResult {
  runId: string;
  state: KlaraSendRunState;
  fromDate: string;
  untilDate: string;
  sentCount: number;
  rejectedCount: number;
  uncertainCount: number;
  notAttemptedCount: number;
  abortReason: string | null;
  lines: KlaraSendLineResult[];
}
