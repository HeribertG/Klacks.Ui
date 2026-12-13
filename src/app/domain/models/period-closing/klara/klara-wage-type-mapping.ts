// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraWageTypeTarget } from './klara-wage-type-target';

/**
 * Klacks payroll sources to KLARA codes (backend KlaraWageTypeMappingDto); absences are keyed by absence id.
 * A missing target leaves that source unsent.
 */
export interface KlaraWageTypeMapping {
  baseHours: KlaraWageTypeTarget | null;
  surchargeHours: KlaraWageTypeTarget | null;
  absences: Record<string, KlaraWageTypeTarget>;
}
