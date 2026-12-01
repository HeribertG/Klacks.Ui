// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * HTTP service for managing personal access tokens.
 * @param getTokenList - Loads all token metadata of the current user
 * @param createToken - Creates a new token and returns the plaintext token exactly once
 * @param revokeToken - Revokes (deletes) the token with the given id
 * @param getMcpEndpoint - Loads the public MCP address that AI tools connect to
 */

import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { IPersonalAccessToken } from 'src/app/domain/models/settings/personal-access-token';
import { IPersonalAccessTokenCreate } from 'src/app/domain/models/settings/personal-access-token-create.interface';
import { IMcpEndpoint } from 'src/app/domain/models/settings/mcp-endpoint.interface';
import { MCP_ENDPOINT_PATH } from 'src/app/domain/constants/mcp-endpoint.constants';
import { IPersonalAccessTokenCreated } from 'src/app/domain/models/settings/personal-access-token-created.interface';
import { retry } from 'rxjs/operators';
import { retryTransientHttpErrors } from 'src/app/infrastructure/helpers/http-retry.helper';

@Injectable({
  providedIn: 'root',
})
export class DataPersonalAccessTokenService {
  private httpClient = inject(HttpClient);

  getTokenList() {
    return this.httpClient
      .get<IPersonalAccessToken[]>(`${environment.baseUrl}personal-access-tokens`)
      .pipe(retry(3));
  }

  getMcpEndpoint() {
    return this.httpClient.get<IMcpEndpoint>(`${environment.baseUrl}${MCP_ENDPOINT_PATH}`);
  }

  createToken(value: IPersonalAccessTokenCreate) {
    return this.httpClient.post<IPersonalAccessTokenCreated>(
      `${environment.baseUrl}personal-access-tokens`,
      value
    );
  }

  revokeToken(id: string) {
    return this.httpClient
      .delete(`${environment.baseUrl}personal-access-tokens/` + id)
      .pipe(retryTransientHttpErrors());
  }
}
