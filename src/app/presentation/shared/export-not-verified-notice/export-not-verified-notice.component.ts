// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Non-blocking warning shown wherever an export format is selected: the format was never checked with a real
 * import into its target program. It only informs; the export stays possible. Nothing is rendered for a
 * live-verified format.
 * @param liveVerified - Whether a real import of the selected format into its target program is documented
 */

import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { EXPORT_NOT_LIVE_VERIFIED_KEYS } from 'src/app/domain/constants/export-not-live-verified.constants';

@Component({
  selector: 'app-export-not-verified-notice',
  templateUrl: './export-not-verified-notice.component.html',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExportNotVerifiedNoticeComponent {
  readonly liveVerified = input.required<boolean>();

  readonly warningKey = EXPORT_NOT_LIVE_VERIFIED_KEYS.warning;
}
