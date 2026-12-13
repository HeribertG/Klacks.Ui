// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { PayrollExportBlocker } from '../payroll-export-blocker';
import { KlaraPreviewLine } from './klara-preview-line';

/**
 * Result of the KLARA dry run (backend KlaraPreviewDto). runId and planHash confirm the send; expiresAt is the UTC
 * instant after which the dry run must be repeated. fromDate/untilDate are calendar dates.
 */
export interface KlaraPreview {
  runId: string | null;
  planHash: string | null;
  fromDate: string;
  untilDate: string;
  expiresAt: string | null;
  isComplete: boolean;
  blockers: PayrollExportBlocker[];
  blockerTotal: number;
  lines: KlaraPreviewLine[];
  personCount: number;
  sendableLineCount: number;
  blockedLineCount: number;
  canSend: boolean;
  payslipMayBeCreatedByDryRun: boolean;
  supplementCsvFormat: string;
}
