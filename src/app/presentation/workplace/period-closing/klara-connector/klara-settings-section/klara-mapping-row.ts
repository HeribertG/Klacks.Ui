// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraQuantityUnit } from 'src/app/domain/models/period-closing/klara/klara-quantity-unit';

/**
 * One editable row of the KLARA mapping editor: a Klacks source (worked hours, surcharge hours or one absence) with
 * the KLARA code and unit typed for it. An empty code leaves the source unsent.
 * @param key - 'base', 'surcharge' or the absence id
 * @param labelKey - Translation key of the source, for worked and surcharge hours
 * @param label - Name of the absence, for absence rows
 */
export interface KlaraMappingRow {
  key: string;
  labelKey: string | null;
  label: string;
  code: string;
  unit: KlaraQuantityUnit;
}
