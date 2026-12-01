// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Rules tab of the AI tool connections card: the switch for the sign-in page (mode trusted or off), the write and
 * local-program switches (shown only while the sign-in page is on) and the collapsible list of own trusted redirect targets.
 * @param settings - The OAuth connection settings group of the app settings (saved through the settings change trigger)
 * @param targetsOpen - True while the area for further trusted tools is expanded
 * @param newTarget - Text of the address input for a new trusted target
 * @param targetErrorKey - Translation key of the validation message of the last rejected address, null when none
 */

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { IconAngleDownComponent } from 'src/app/presentation/icons/icon-angle-down.component';
import { IconAngleRightComponent } from 'src/app/presentation/icons/icon-angle-right.component';
import { DataManagementSettingsService } from 'src/app/domain/services/settings/data-management-settings.service';
import {
  OAUTH_CONNECTION_MODE,
  OAUTH_CUSTOM_TARGET_MAX_ENTRIES,
} from 'src/app/domain/constants/oauth-connection.constants';
import { IOAuthConnectionSettings } from 'src/app/domain/models/settings/oauth-connection-settings.interface';
import { OAuthConnectionMode } from 'src/app/domain/models/settings/oauth-connection-mode.type';
import { checkNewOAuthCustomTarget } from 'src/app/domain/helpers/oauth-custom-targets.helper';

@Component({
  selector: 'app-oauth-connection-settings',
  templateUrl: './oauth-connection-settings.component.html',
  styleUrls: ['./oauth-connection-settings.component.scss'],
  standalone: true,
  imports: [TranslateModule, IconAngleDownComponent, IconAngleRightComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OAuthConnectionSettingsComponent {
  private dataManagementSettingsService = inject(DataManagementSettingsService);

  public readonly settings = this.dataManagementSettingsService.appSettings.oauthConnectionSettings;
  public readonly newTarget = signal('');
  public readonly targetErrorKey = signal<string | null>(null);
  public readonly targetsOpen = signal(false);

  public readonly maxTargets = OAUTH_CUSTOM_TARGET_MAX_ENTRIES;

  public readonly isOff = computed(() => this.settings().mode === OAUTH_CONNECTION_MODE.Off);
  public readonly limitReached = computed(
    () => this.settings().customTargets.length >= OAUTH_CUSTOM_TARGET_MAX_ENTRIES,
  );

  setEnabled(enabled: boolean): void {
    const mode: OAuthConnectionMode = enabled ? OAUTH_CONNECTION_MODE.Trusted : OAUTH_CONNECTION_MODE.Off;
    this.update((current) => ({ ...current, mode }));
  }

  toggleTargets(): void {
    this.targetsOpen.update((open) => !open);
  }

  setAllowLoopback(allowLoopback: boolean): void {
    this.update((current) => ({ ...current, allowLoopback }));
  }

  setAllowWrite(allowWrite: boolean): void {
    this.update((current) => ({ ...current, allowWrite }));
  }

  onTargetInput(value: string): void {
    this.newTarget.set(value);
    this.targetErrorKey.set(null);
  }

  addTarget(): void {
    const check = checkNewOAuthCustomTarget(this.settings().customTargets, this.newTarget());
    if (check.errorKey !== null) {
      this.targetErrorKey.set(check.errorKey);
      return;
    }
    this.update((current) => ({ ...current, customTargets: [...current.customTargets, check.canonical] }));
    this.newTarget.set('');
    this.targetErrorKey.set(null);
  }

  removeTarget(target: string): void {
    this.update((current) => ({
      ...current,
      customTargets: current.customTargets.filter((entry) => entry !== target),
    }));
  }

  private update(change: (current: IOAuthConnectionSettings) => IOAuthConnectionSettings): void {
    this.settings.update(change);
    this.dataManagementSettingsService.settingsChangeTrigger.update((value) => value + 1);
  }
}
