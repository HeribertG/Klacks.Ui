// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraQuantityUnit } from './klara-quantity-unit';

/**
 * A KLARA salary-type code with the unit the administrator declares for it (backend KlaraWageTypeTargetDto).
 */
export interface KlaraWageTypeTarget {
  code: string;
  unit: KlaraQuantityUnit;
}
