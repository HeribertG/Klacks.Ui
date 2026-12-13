// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Confirms a KLARA dry run and sends its lines (backend KlaraSendRequest). confirmed must be true.
 */
export interface KlaraSendRequest {
  runId: string;
  planHash: string;
  confirmed: boolean;
}
