// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * errorCode values of the KLARA connector's 409 answers (backend KlaraConnectorErrorCodes).
 */
export const KLARA_CONNECTOR_ERROR_CODES = {
  notConfigured: 'klaraNotConfigured',
  keyRefused: 'klaraKeyRefused',
  rateLimited: 'klaraRateLimited',
  unavailable: 'klaraUnavailable',
  previewExpired: 'klaraPreviewExpired',
  planMismatch: 'klaraPlanMismatch',
  runNotPreviewed: 'klaraRunNotPreviewed',
  contentChanged: 'klaraContentChanged',
  notResolvable: 'klaraLedgerNotResolvable',
} as const;
