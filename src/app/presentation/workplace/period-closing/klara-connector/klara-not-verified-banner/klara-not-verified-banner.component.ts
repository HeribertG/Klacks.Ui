// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Persistent, non-blocking warning shown in every KLARA view: the connector was built from KLARA's public
 * documentation and has never been checked against a real KLARA account (owner decision 2026-12-12).
 */

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-klara-not-verified-banner',
  templateUrl: './klara-not-verified-banner.component.html',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KlaraNotVerifiedBannerComponent {}
