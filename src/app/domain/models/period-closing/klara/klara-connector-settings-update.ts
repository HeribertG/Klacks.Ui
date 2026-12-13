// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraEmployeeNumberField } from './klara-employee-number-field';
import { KlaraWageTypeMapping } from './klara-wage-type-mapping';

/**
 * Saves the KLARA connector settings (backend KlaraConnectorSettingsUpdateRequest). apiKey null keeps the stored key.
 */
export interface KlaraConnectorSettingsUpdate {
  apiKey: string | null;
  employeeNumberField: KlaraEmployeeNumberField;
  mapping: KlaraWageTypeMapping;
}
