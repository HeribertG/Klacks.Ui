// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * KLARA payroll connector card on the period-closing page (administrators only; the page decides whether it is
 * shown). It always shows the "never verified against a real KLARA" banner and switches between sending a month,
 * the open (uncertain) sends and the connector settings. The settings are loaded once here: on the public playground
 * the server refuses the connector, and the card then shows only that notice.
 * @param activeTab - Visible sub-view
 * @param settings - Loaded connector settings, null until loaded
 * @param loadErrorKey - Translation key of a failed settings load
 */

import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { KlaraConnectorService } from 'src/app/domain/services/period-closing/klara-connector.service';
import { KlaraConnectorSettings } from 'src/app/domain/models/period-closing/klara/klara-connector-settings';
import { isKlaraPlaygroundBlocked, klaraErrorKey } from 'src/app/domain/helpers/klara-connector.helper';
import { KlaraNotVerifiedBannerComponent } from '../klara-not-verified-banner/klara-not-verified-banner.component';
import { KlaraSettingsSectionComponent } from '../klara-settings-section/klara-settings-section.component';
import { KlaraSendSectionComponent } from '../klara-send-section/klara-send-section.component';
import { KlaraOpenEntriesSectionComponent } from '../klara-open-entries-section/klara-open-entries-section.component';
import { KlaraConnectorTabKey } from './klara-connector-tab-key';

@Component({
  selector: 'app-klara-connector-card',
  templateUrl: './klara-connector-card.component.html',
  styleUrls: ['./klara-connector-card.component.scss'],
  standalone: true,
  imports: [
    TranslateModule,
    KlaraNotVerifiedBannerComponent,
    KlaraSettingsSectionComponent,
    KlaraSendSectionComponent,
    KlaraOpenEntriesSectionComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KlaraConnectorCardComponent implements OnInit {
  private klara = inject(KlaraConnectorService);

  public readonly tabs: readonly KlaraConnectorTabKey[] = ['send', 'open', 'settings'];
  public activeTab = signal<KlaraConnectorTabKey>('send');
  public settings = signal<KlaraConnectorSettings | null>(null);
  public loadErrorKey = signal<string | null>(null);
  public playgroundBlocked = signal<boolean>(false);

  public isConfigured = computed<boolean>(() => {
    const settings = this.settings();
    return settings !== null && settings.apiKeySet && settings.employeeNumberField !== null;
  });

  ngOnInit(): void {
    this.loadSettings();
  }

  setTab(tab: KlaraConnectorTabKey): void {
    this.activeTab.set(tab);
  }

  onSettingsChanged(settings: KlaraConnectorSettings): void {
    this.settings.set(settings);
  }

  loadSettings(): void {
    this.loadErrorKey.set(null);
    this.klara.getSettings().subscribe({
      next: (settings) => this.settings.set(settings),
      error: (error: unknown) => {
        this.playgroundBlocked.set(isKlaraPlaygroundBlocked(error));
        this.loadErrorKey.set(klaraErrorKey(error));
      },
    });
  }
}
