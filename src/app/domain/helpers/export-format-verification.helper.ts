// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Tells whether the selected export format is live-verified (a real import into its target program is documented).
 * A key missing from the options counts as not verified, so the warning shows rather than hides when in doubt.
 * @param options - Export format choices offered by the select box
 * @param key - Key of the currently selected format
 */

import { ExportFormatOption } from 'src/app/domain/models/period-closing/export-format-option';

export function isSelectedFormatLiveVerified(options: readonly ExportFormatOption[], key: string): boolean {
  return options.find((option) => option.key === key)?.liveVerified === true;
}
