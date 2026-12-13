// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { ExportFormat } from './export-format';

export interface ExportFormatOption {
  key: ExportFormat;
  labelKey: string;
  liveVerified: boolean;
}
