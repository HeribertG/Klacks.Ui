// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraSendResult } from './klara-send-result';

/**
 * What the send view shows after a send: the result, and when the send request itself failed, the translation key of
 * that failure; the result was then read back from the server's ledger.
 */
export interface KlaraSendOutcome {
  result: KlaraSendResult;
  failureKey: string | null;
}
