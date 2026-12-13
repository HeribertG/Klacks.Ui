// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraLineBlockReason } from './klara-line-block-reason';
import { KlaraQuantityUnit } from './klara-quantity-unit';

/**
 * One line of the KLARA dry run (backend KlaraPreviewLineDto). month is a calendar date (first day of the month).
 * csvListAlreadyExported warns that the klara-ch list of the period was already exported for the person.
 */
export interface KlaraPreviewLine {
  clientId: string;
  idNumber: number;
  clientName: string;
  month: string;
  klaraCode: string;
  unit: KlaraQuantityUnit;
  quantity: number;
  sources: string;
  contentHash: string;
  klaraEmployeeId: number | null;
  klaraEmployeeName: string | null;
  klaraContractId: number | null;
  klaraPayslipId: number | null;
  blockReason: KlaraLineBlockReason;
  blockDetail: string | null;
  csvListAlreadyExported: boolean;
}
