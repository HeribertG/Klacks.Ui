// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * HTTP client of the KLARA payroll connector (api/backend/KlaraConnector, Admin only, blocked on the playground).
 * Reads retry on transient errors; the writing calls (save, key removal, connection test, dry run, send, resolve) are
 * sent once, because the dry run may create a payslip in KLARA and the send is not idempotent.
 */

import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { retryTransientHttpErrors } from 'src/app/infrastructure/helpers/http-retry.helper';
import { KLARA_CONNECTOR_API_PATH } from 'src/app/domain/constants/klara-connector.constants';
import { KlaraConnectorSettings } from 'src/app/domain/models/period-closing/klara/klara-connector-settings';
import { KlaraConnectorSettingsUpdate } from 'src/app/domain/models/period-closing/klara/klara-connector-settings-update';
import { KlaraConnectionTestResult } from 'src/app/domain/models/period-closing/klara/klara-connection-test-result';
import { KlaraPreview } from 'src/app/domain/models/period-closing/klara/klara-preview';
import { KlaraPreviewRequest } from 'src/app/domain/models/period-closing/klara/klara-preview-request';
import { KlaraSendRequest } from 'src/app/domain/models/period-closing/klara/klara-send-request';
import { KlaraSendResult } from 'src/app/domain/models/period-closing/klara/klara-send-result';
import { KlaraLedgerEntry } from 'src/app/domain/models/period-closing/klara/klara-ledger-entry';
import { KlaraResolveLedgerRequest } from 'src/app/domain/models/period-closing/klara/klara-resolve-ledger-request';

@Injectable({ providedIn: 'root' })
export class DataKlaraConnectorService {
  private httpClient = inject(HttpClient);
  private readonly base = `${environment.baseUrl}${KLARA_CONNECTOR_API_PATH}`;

  getSettings(): Observable<KlaraConnectorSettings> {
    return this.httpClient.get<KlaraConnectorSettings>(`${this.base}/settings`).pipe(retryTransientHttpErrors());
  }

  saveSettings(settings: KlaraConnectorSettingsUpdate): Observable<KlaraConnectorSettings> {
    return this.httpClient.put<KlaraConnectorSettings>(`${this.base}/settings`, settings);
  }

  removeApiKey(): Observable<KlaraConnectorSettings> {
    return this.httpClient.delete<KlaraConnectorSettings>(`${this.base}/api-key`);
  }

  testConnection(): Observable<KlaraConnectionTestResult> {
    return this.httpClient.post<KlaraConnectionTestResult>(`${this.base}/test-connection`, {});
  }

  preview(request: KlaraPreviewRequest): Observable<KlaraPreview> {
    return this.httpClient.post<KlaraPreview>(`${this.base}/preview`, request);
  }

  send(request: KlaraSendRequest): Observable<KlaraSendResult> {
    return this.httpClient.post<KlaraSendResult>(`${this.base}/send`, request);
  }

  getRun(runId: string): Observable<KlaraSendResult> {
    return this.httpClient.get<KlaraSendResult>(`${this.base}/run/${runId}`).pipe(retryTransientHttpErrors());
  }

  listOpenLedgerEntries(): Observable<KlaraLedgerEntry[]> {
    return this.httpClient.get<KlaraLedgerEntry[]>(`${this.base}/ledger/open`).pipe(retryTransientHttpErrors());
  }

  resolveLedgerEntry(entryId: string, request: KlaraResolveLedgerRequest): Observable<KlaraLedgerEntry> {
    return this.httpClient.post<KlaraLedgerEntry>(`${this.base}/ledger/${entryId}/resolve`, request);
  }
}
