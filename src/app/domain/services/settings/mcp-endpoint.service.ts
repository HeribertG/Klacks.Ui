// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Holds the public MCP address that AI tools connect to, with its load state and whether it is a loopback address.
 * Provided per component, so a running request ends with the component that asked for the address.
 * @param url - The loaded address, empty until it is loaded
 * @param state - Loading, loaded or failed (also failed when the server answers without an address)
 * @param isLoopback - True when the address only works on the computer running Klacks
 */

import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { DataPersonalAccessTokenService } from 'src/app/infrastructure/api/settings/data-personal-access-token.service';
import { MCP_ENDPOINT_LOAD_STATE } from 'src/app/domain/constants/mcp-endpoint.constants';
import { McpEndpointLoadState } from 'src/app/domain/models/settings/mcp-endpoint-load-state.type';
import { isLoopbackEndpointUrl } from 'src/app/domain/helpers/loopback-endpoint.helper';

@Injectable()
export class McpEndpointService {
  private readonly tokenApi = inject(DataPersonalAccessTokenService);
  private readonly destroyRef = inject(DestroyRef);
  private request: Subscription | null = null;

  readonly url = signal('');
  readonly state = signal<McpEndpointLoadState>(MCP_ENDPOINT_LOAD_STATE.Loading);
  readonly isLoopback = computed(() => isLoopbackEndpointUrl(this.url()));

  load(): void {
    this.request?.unsubscribe();
    this.state.set(MCP_ENDPOINT_LOAD_STATE.Loading);
    this.request = this.tokenApi
      .getMcpEndpoint()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (endpoint) => this.onLoaded(endpoint?.url ?? ''),
        error: () => this.onFailed(),
      });
  }

  private onLoaded(url: string): void {
    if (!url) {
      this.onFailed();
      return;
    }
    this.url.set(url);
    this.state.set(MCP_ENDPOINT_LOAD_STATE.Loaded);
  }

  private onFailed(): void {
    this.url.set('');
    this.state.set(MCP_ENDPOINT_LOAD_STATE.Failed);
  }
}
