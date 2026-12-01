// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Settings card for connecting external AI tools to the MCP interface of Klacks, in three tabs: the address to enter
 * in the tool with instructions (connect), the list of connected tools and access tokens (tools) and the trust rules of
 * the sign-in page (rules). Opens the tab a Klacksy in-page target belongs to: the settings page hands the requested
 * target in, so a card that is only rendered after the request (section collapsed, expert mode off) still opens the
 * right tab, and the card reports the request as handled so a later re-creation does not repeat it. The address is
 * loaded once per card instance; a failure is shown as text on the connect tab.
 * @param requestedTarget - Klacksy in-page target the settings page last requested, null when none is pending
 * @param requestHandled - Emits once the card has taken over a requested target
 * @param activeTab - Currently visible tab (connect, tools or rules)
 * @param isSignInOff - True while the sign-in page for tools is switched off in the rules
 */

import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnInit, output, signal, untracked } from '@angular/core';
import { Clipboard } from '@angular/cdk/clipboard';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { PersonalAccessTokensComponent } from '../personal-access-tokens/personal-access-tokens.component';
import { OAuthConnectionSettingsComponent } from '../oauth-connection-settings/oauth-connection-settings.component';
import { IconCopyGreyComponent } from 'src/app/presentation/icons/icon-copy-grey.component';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { McpEndpointService } from 'src/app/domain/services/settings/mcp-endpoint.service';
import { DataManagementSettingsService } from 'src/app/domain/services/settings/data-management-settings.service';
import { MCP_ENDPOINT_LOAD_STATE } from 'src/app/domain/constants/mcp-endpoint.constants';
import { OAUTH_CONNECTION_MODE } from 'src/app/domain/constants/oauth-connection.constants';
import { AI_TOOL_CONNECTIONS_TAB_TARGETS, AiToolConnectionsTab } from './ai-tool-connections-target.constants';

const COPIED_TOAST_KEY = 'setting.aiToolConnections.connect.copied';
const TOAST_SUCCESS_KEY = 'TOAST_SUCCESS';

@Component({
  selector: 'app-ai-tool-connections',
  templateUrl: './ai-tool-connections.component.html',
  styleUrls: ['./ai-tool-connections.component.scss'],
  standalone: true,
  imports: [TranslateModule, IconCopyGreyComponent, PersonalAccessTokensComponent, OAuthConnectionSettingsComponent],
  providers: [McpEndpointService],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiToolConnectionsComponent implements OnInit {
  private readonly endpointService = inject(McpEndpointService);
  private readonly settingsService = inject(DataManagementSettingsService);
  private readonly clipboard = inject(Clipboard);
  private readonly toastService = inject(ToastShowService);
  private readonly translate = inject(TranslateService);

  readonly requestedTarget = input<string | null>(null);
  readonly requestHandled = output<void>();

  readonly activeTab = signal<AiToolConnectionsTab>('connect');

  readonly endpointUrl = this.endpointService.url;
  readonly isEndpointLoading = computed(() => this.endpointService.state() === MCP_ENDPOINT_LOAD_STATE.Loading);
  readonly isEndpointFailed = computed(() => this.endpointService.state() === MCP_ENDPOINT_LOAD_STATE.Failed);
  readonly isEndpointLoopback = computed(
    () => this.endpointService.state() === MCP_ENDPOINT_LOAD_STATE.Loaded && this.endpointService.isLoopback(),
  );
  readonly isSignInOff = computed(
    () => this.settingsService.appSettings.oauthConnectionSettings().mode === OAUTH_CONNECTION_MODE.Off,
  );

  constructor() {
    effect(() => {
      const target = this.requestedTarget();
      if (target === null) {
        return;
      }
      untracked(() => {
        const tab = AI_TOOL_CONNECTIONS_TAB_TARGETS[target];
        if (tab) {
          this.setTab(tab);
        }
        this.requestHandled.emit();
      });
    });
  }

  ngOnInit(): void {
    this.endpointService.load();
  }

  setTab(tab: AiToolConnectionsTab): void {
    this.activeTab.set(tab);
  }

  onTabKey(event: Event, tab: AiToolConnectionsTab): void {
    event.preventDefault();
    this.setTab(tab);
  }

  onCopyAddress(): void {
    const url = this.endpointUrl();
    if (!url || !this.clipboard.copy(url)) {
      return;
    }
    this.toastService.showSuccess(this.translate.instant(COPIED_TOAST_KEY), this.translate.instant(TOAST_SUCCESS_KEY));
  }
}
