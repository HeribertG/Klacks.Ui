// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { KlaraEmployeeNumberField } from './klara-employee-number-field';
import { KlaraWageTypeMapping } from './klara-wage-type-mapping';

/**
 * KLARA connector settings as the server returns them (backend KlaraConnectorSettingsDto). The API key itself is
 * never returned, only apiKeySet.
 */
export interface KlaraConnectorSettings {
  apiKeySet: boolean;
  employeeNumberField: KlaraEmployeeNumberField | null;
  mapping: KlaraWageTypeMapping;
  baseUrl: string;
}
