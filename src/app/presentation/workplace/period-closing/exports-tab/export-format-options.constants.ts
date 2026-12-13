// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { FORMAT_LABEL_PREFIX } from 'src/app/domain/constants/export-format-label.constants';
import { ExportFormat } from 'src/app/domain/models/period-closing/export-format';
import { ExportFormatOption } from 'src/app/domain/models/period-closing/export-format-option';

export const DEFAULT_EXPORT_FORMAT: ExportFormat = 'xml';

export const DEFAULT_EXPORT_FORMAT_OPTION: ExportFormatOption = {
  key: DEFAULT_EXPORT_FORMAT,
  labelKey: `${FORMAT_LABEL_PREFIX}${DEFAULT_EXPORT_FORMAT}`,
  liveVerified: false,
};
