// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Fixed values of the KLARA payroll connector in the Ui.
 * @param KLARA_CONNECTOR_API_PATH - Path segment of the connector endpoints below the backend base URL; also the quiet
 *   caller-handled path, because every KLARA view reports its own errors
 * @param KLARA_CSV_FORMAT_KEY - Export format key of the KLARA CSV list used for supplements
 * @param KLARA_RESOLVE_NOTE_MAX_LENGTH - Maximum length of the note when an open ledger row is cleared (backend
 *   KlaraLedgerLimits.ResolutionNoteMaxLength)
 * @param KLARA_CODE_MAX_LENGTH - Maximum length of a KLARA code (backend KlaraLedgerLimits.CodeMaxLength)
 */
export const KLARA_CONNECTOR_API_PATH = 'KlaraConnector';

export const KLARA_CSV_FORMAT_KEY = 'klara-ch';

export const KLARA_RESOLVE_NOTE_MAX_LENGTH = 1000;

export const KLARA_CODE_MAX_LENGTH = 64;
