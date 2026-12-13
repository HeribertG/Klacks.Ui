// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Requests a KLARA dry run for whole calendar months; both values are calendar-date wire values.
 */
export interface KlaraPreviewRequest {
  fromDate: string;
  untilDate: string;
}
