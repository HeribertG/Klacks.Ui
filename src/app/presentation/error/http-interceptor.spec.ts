// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { HTTP_INTERCEPTORS, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { ResponseInterceptor } from './http-interceptor';
import { WorkplaceStateService } from '../../application/services/workplace-state.service';
import { ToastShowService } from '../toast/toast-show.service';
import { NavigationService } from 'src/app/presentation/services/navigation.service';
import { DataTranslationService } from 'src/app/infrastructure/api/translation/data-translation.service';
import { BackendAvailabilityService } from 'src/app/application/services/backend-availability.service';
import { WORK_CONFLICT } from 'src/app/domain/constants/work-conflict.constants';
import { WorkConflictMessageService } from './work-conflict-message.service';
import { WorkRefusalExplainService } from 'src/app/presentation/services/work-refusal-explain.service';
import { ScenarioVariantService } from 'src/app/domain/services/schedule/scenario-variant.service';
import { DomainMessages } from 'src/app/domain/constants/messages';
import {
  PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE,
  PLAYGROUND_FEATURE_BLOCKED_I18N_KEY,
  PLAYGROUND_PROMPT_REJECTED_I18N_KEY,
  PLAYGROUND_PROMPT_TOO_LONG_ERROR_CODE,
  PLAYGROUND_TOKEN_LIMIT_ERROR_CODE,
  PLAYGROUND_TOKEN_LIMIT_I18N_KEY,
} from 'src/app/domain/constants/playground.constants';
import {
  ACCOUNT_REGISTRATION_REASONS,
  ACCOUNT_REGISTRATION_REJECTED_ERROR_CODE,
} from 'src/app/domain/constants/account-registration.constants';

const API_REQUEST_URL = '/api/backend/resource';
const FOREIGN_REQUEST_URL = 'https://third-party.example.com/api/route';

const BAD_GATEWAY = { status: 502, statusText: 'Bad Gateway' };
const GATEWAY_TIMEOUT = { status: 504, statusText: 'Gateway Timeout' };
const GATEWAY_FAILURE_RESPONSES = [BAD_GATEWAY, GATEWAY_TIMEOUT];
const SERVICE_UNAVAILABLE = { status: 503, statusText: 'Service Unavailable' };

const NOT_FOUND = { status: 404, statusText: 'Not Found' };
const CONNECTION_FAILED_STATUS = 0;
const HTTP_ERROR_404_KEY = 'HTTP_ERROR_404';
const NOT_FOUND_TOAST_NAME = '404';

const KLACKSY_LEARNING_PHRASE_URL = '/api/backend/assistant/learning/phrases/1';
const CONFLICT = { status: 409, statusText: 'Conflict' };
const SERVER_ERROR = { status: 500, statusText: 'Internal Server Error' };

const CLIENT_IMPORT_PARSE_URL = '/api/backend/ClientImport/Parse';
const BAD_REQUEST = { status: 400, statusText: 'Bad Request' };
const PAYLOAD_TOO_LARGE = { status: 413, statusText: 'Payload Too Large' };
const TOO_MANY_REQUESTS = { status: 429, statusText: 'Too Many Requests' };

const WORKS_URL = '/api/backend/Works/';
const WORK_BOOKING_BODY = { clientId: 'client-1', shiftId: 'shift-1', currentDate: '2027-03-10T00:00:00.000Z' };
const WORK_CONFLICT_MESSAGE = 'Anna Muster is missing the mandatory qualification';
const WORK_BOOKING_TARGET = { clientId: 'client-1', shiftId: 'shift-1', date: '2027-03-10T00:00:00.000Z' };
const WORK_REFUSAL_SUBJECT = { client: 'Anna Muster', date: '10.03.2027', shift: 'Frühdienst' };
const ASK_KLACKSY_ACTION = { label: 'Why? Ask Klacksy', onClick: () => undefined };
const BULK_WORKS_URL = '/api/backend/Works/Bulk';
const REASSIGN_WORK_URL = '/api/backend/Works/work-1/ReassignClient';

const KNOWLEDGE_INDEX_SYNC_STATUS_URL = '/api/config/knowledge-index/sync-status';
const AUTOFILL_RUNS_ACTIVE_URL = '/api/backend/AutofillRuns/Active';
const ERP_IMPORT_FILES_URL = '/api/backend/ErpDropPoints/files';
const ERP_DROP_FOLDER_URL = '/api/backend/ErpDropPoints/default/folder';
const ERP_IMPORT_FILE_RETRY_URL = '/api/backend/ErpDropPoints/files/3f2b8c1e-0d4a-4b6e-9f1a-2c3d4e5f6a7b/retry';
const SEAL_PERIOD_URL = '/api/backend/PeriodClosing/Seal';
const CONFIRM_WORK_URL = '/api/backend/Works/3f2b8c1e-0d4a-4b6e-9f1a-2c3d4e5f6a7b/Confirm';
const EXPLAIN_OFFER_STATE_URL = '/api/backend/assistant/explain-offers/shift-holiday-options';
const ENGINE_UPGRADE_URL = '/api/backend/update/EngineUpgrade';
const MCP_ENDPOINT_URL = '/api/backend/personal-access-tokens/mcp-endpoint';
const FORBIDDEN = { status: 403, statusText: 'Forbidden' };
const QUIET_POLL_FAILURE_RESPONSES = [NOT_FOUND, FORBIDDEN, SERVER_ERROR];

const SETUP_COMPLETE_OWN_ADMIN_URL = '/api/backend/Setup/CompleteOwnAdmin';
const SETUP_STATUS_URL = '/api/backend/Setup/Status';
const REGISTER_USER_URL = '/api/backend/Accounts/RegisterUser/';
const REGISTRATION_TOAST_NAME = 'ACCOUNT_REGISTRATION';
const UNKNOWN_REASON_KEY = 'accountRegistration.reason.unknown';
const registrationRejection = (reasons: string[]) => ({
  title: 'Bad Request',
  status: BAD_REQUEST.status,
  detail: 'rejected',
  errorCode: ACCOUNT_REGISTRATION_REJECTED_ERROR_CODE,
  reasons,
});

const GEO_SERVICES_URLS = [
  '/api/backend/GeoServicesConfig',
  '/api/backend/Geocoding/Search',
  '/api/backend/Routing/OsrmRoute',
];

describe('ResponseInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let toastShowService: any;
  let backendAvailabilityService: any;
  let variantMode: boolean;
  let workplaceStateService: {
    isDirty: boolean;
    isSavedOrReset: boolean;
    showProgressSpinner: ReturnType<typeof vi.fn>;
  };

  const shownWorkConflictMessage = (): boolean =>
    toastShowService.showError.mock.calls.some((call: unknown[]) => call[0] === WORK_CONFLICT_MESSAGE);

  const expectRequestToFail = (url: string): { status: number | null } => {
    const captured: { status: number | null } = { status: null };
    httpClient.get(url).subscribe({
      next: () => {
        throw new Error('Request should have failed');
      },
      error: (error: HttpErrorResponse) => {
        captured.status = error.status;
      },
    });
    return captured;
  };

  beforeEach(() => {
    variantMode = false;
    workplaceStateService = {
      isDirty: false,
      isSavedOrReset: false,
      showProgressSpinner: vi.fn(),
    };
    const toastShowServiceSpy = {
      showError: vi.fn(),
      showInfo: vi.fn(),
    };
    const navigationServiceSpy = {
      navigateToError: vi.fn(),
    };
    const translateServiceSpy = {
      currentLang: 'en',
      instant: vi.fn((key: string) => key),
    };
    const dataTranslationServiceSpy = {
      translateToAll: vi.fn(),
    };
    const backendAvailabilityServiceSpy = {
      reportReachable: vi.fn(),
      reportUnavailable: vi.fn(),
    };
    const workConflictMessageServiceSpy = {
      buildMessage: vi.fn(() => WORK_CONFLICT_MESSAGE),
      resolveDiagnosisSubject: vi.fn(() => null),
    };
    const workRefusalExplainServiceSpy = {
      buildAskAction: vi.fn(() => ASK_KLACKSY_ACTION),
    };

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: HTTP_INTERCEPTORS,
          useClass: ResponseInterceptor,
          multi: true,
        },
        { provide: WorkplaceStateService, useValue: workplaceStateService },
        { provide: ToastShowService, useValue: toastShowServiceSpy },
        { provide: NavigationService, useValue: navigationServiceSpy },
        { provide: TranslateService, useValue: translateServiceSpy },
        { provide: DataTranslationService, useValue: dataTranslationServiceSpy },
        { provide: BackendAvailabilityService, useValue: backendAvailabilityServiceSpy },
        { provide: WorkConflictMessageService, useValue: workConflictMessageServiceSpy },
        { provide: WorkRefusalExplainService, useValue: workRefusalExplainServiceSpy },
        { provide: ScenarioVariantService, useValue: { isVariantMode: () => variantMode } },
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    toastShowService = TestBed.inject(ToastShowService) as any;
    backendAvailabilityService = TestBed.inject(BackendAvailabilityService) as any;
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('gateway failures on the own API (reverse proxy answers for a dead backend)', () => {
    it.each(GATEWAY_FAILURE_RESPONSES)(
      'reports $status as a backend outage without showing an error toast',
      (response) => {
        const captured = expectRequestToFail(API_REQUEST_URL);

        const req = httpMock.expectOne(API_REQUEST_URL);
        req.flush(null, response);

        expect(backendAvailabilityService.reportUnavailable).toHaveBeenCalledTimes(1);
        expect(toastShowService.showError).not.toHaveBeenCalled();
        expect(toastShowService.showInfo).not.toHaveBeenCalled();
        expect(captured.status).toBe(response.status);
      }
    );

    it('does not report an outage for 503, which the API itself returns for a dead downstream', () => {
      const captured = expectRequestToFail(API_REQUEST_URL);

      const req = httpMock.expectOne(API_REQUEST_URL);
      req.flush(null, SERVICE_UNAVAILABLE);

      expect(backendAvailabilityService.reportUnavailable).not.toHaveBeenCalled();
      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(SERVICE_UNAVAILABLE.status);
    });

    it('does not report an outage for a gateway status from a foreign host', () => {
      const captured = expectRequestToFail(FOREIGN_REQUEST_URL);

      const req = httpMock.expectOne(FOREIGN_REQUEST_URL);
      req.flush(null, BAD_GATEWAY);

      expect(backendAvailabilityService.reportUnavailable).not.toHaveBeenCalled();
      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(BAD_GATEWAY.status);
    });
  });

  describe('connection failures (status 0)', () => {
    it('still reports the backend unavailable without showing an error toast', () => {
      const captured = expectRequestToFail(API_REQUEST_URL);

      const req = httpMock.expectOne(API_REQUEST_URL);
      req.error(new ProgressEvent('error'));

      expect(backendAvailabilityService.reportUnavailable).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(toastShowService.showInfo).not.toHaveBeenCalled();
      expect(captured.status).toBe(CONNECTION_FAILED_STATUS);
    });
  });

  describe('genuine application errors', () => {
    it('shows the 404 error toast and does not report an outage', () => {
      const captured = expectRequestToFail(API_REQUEST_URL);

      const req = httpMock.expectOne(API_REQUEST_URL);
      req.flush(null, NOT_FOUND);

      expect(toastShowService.showError).toHaveBeenCalledWith(HTTP_ERROR_404_KEY, NOT_FOUND_TOAST_NAME);
      expect(backendAvailabilityService.reportUnavailable).not.toHaveBeenCalled();
      expect(captured.status).toBe(NOT_FOUND.status);
    });
  });

  describe('stop-turn cancel pass-through (Etappe 2 Api endpoint does not exist yet)', () => {
    const CANCEL_TURN_URL = '/api/backend/assistant/chat/turns/turn-1/cancel';

    it('does not show a toast for a 404 on the cancel-turn endpoint', () => {
      const captured = expectRequestToFail(CANCEL_TURN_URL);

      httpMock.expectOne(CANCEL_TURN_URL).flush(null, NOT_FOUND);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(NOT_FOUND.status);
    });

    it('still shows the generic toast for a 500 on the cancel-turn endpoint', () => {
      const captured = expectRequestToFail(CANCEL_TURN_URL);

      httpMock.expectOne(CANCEL_TURN_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(SERVER_ERROR.status);
    });
  });

  describe('unsupported STT language pass-through (the voice flow shows its own persistent hint)', () => {
    const STT_TRANSCRIBE_URL = '/api/backend/assistant/stt/transcribe?locale=ja';
    const UNSUPPORTED_LANGUAGE_BODY = { error: 'Language not supported', code: 'unsupported_language' };

    it('neither toasts nor clears the unsaved-changes flag but fails the request with the original 400', () => {
      workplaceStateService.isDirty = true;
      const captured = expectRequestToFail(STT_TRANSCRIBE_URL);

      httpMock.expectOne(STT_TRANSCRIBE_URL).flush(UNSUPPORTED_LANGUAGE_BODY, BAD_REQUEST);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(workplaceStateService.isDirty).toBe(true);
      expect(captured.status).toBe(BAD_REQUEST.status);
    });

    it('keeps the generic toast for the same error code on any other endpoint', () => {
      const otherUrl = '/api/backend/assistant/other-endpoint';
      const captured = expectRequestToFail(otherUrl);

      httpMock.expectOne(otherUrl).flush(UNSUPPORTED_LANGUAGE_BODY, BAD_REQUEST);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(BAD_REQUEST.status);
    });

    it('keeps the generic toast for any other 400 on the transcribe endpoint', () => {
      const captured = expectRequestToFail(STT_TRANSCRIBE_URL);

      httpMock.expectOne(STT_TRANSCRIBE_URL).flush({ error: 'Bad audio' }, BAD_REQUEST);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(BAD_REQUEST.status);
    });
  });

  describe('scenario summary pass-through (the dialog shows its own unavailable state)', () => {
    const SUMMARY_URL = '/api/backend/AnalyseScenarios/scenario-1/Summary';

    it('does not show a toast for a 404 on the summary endpoint', () => {
      const captured = expectRequestToFail(SUMMARY_URL);

      httpMock.expectOne(SUMMARY_URL).flush(null, NOT_FOUND);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(NOT_FOUND.status);
    });

    it('neither toasts nor leaves the page for a 500 on the summary endpoint, the callers show their own failure', () => {
      const captured = expectRequestToFail(SUMMARY_URL);
      const navigationService = TestBed.inject(NavigationService) as any;

      httpMock.expectOne(SUMMARY_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(navigationService.navigateToError).not.toHaveBeenCalled();
      expect(captured.status).toBe(SERVER_ERROR.status);
    });
  });

  describe('scenario accept pass-through (the scenario actions explain the answer themselves)', () => {
    const ACCEPT_URL = '/api/backend/AnalyseScenarios/scenario-1/Accept';

    it.each([CONFLICT, FORBIDDEN])('does not show a generic toast for a $status on the accept endpoint', (response) => {
      const captured = expectRequestToFail(ACCEPT_URL);

      httpMock.expectOne(ACCEPT_URL).flush(null, response);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(response.status);
    });

    it('still shows the generic toast for a 500 on the accept endpoint', () => {
      const captured = expectRequestToFail(ACCEPT_URL);

      httpMock.expectOne(ACCEPT_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(SERVER_ERROR.status);
    });
  });

  describe('scenario variant pass-through (the key dialog explains refusals itself)', () => {
    const VARIANT_URL = '/api/backend/ScenarioVariants/variant-1';
    const VARIANT_COPY_URL = '/api/backend/ScenarioVariants/variant-1/CopyShifts';

    it.each([BAD_REQUEST, NOT_FOUND, CONFLICT])('does not show a generic toast for a $status on a variant endpoint', (response) => {
      const captured = expectRequestToFail(VARIANT_URL);

      httpMock.expectOne(VARIANT_URL).flush(null, response);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(response.status);
    });

    it('does not show a generic toast for a 400 on the copy endpoint', () => {
      const captured = expectRequestToFail(VARIANT_COPY_URL);

      httpMock.expectOne(VARIANT_COPY_URL).flush(null, BAD_REQUEST);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(BAD_REQUEST.status);
    });

    it('passes a 500 of the key list through, so the dialog shows its failed state and stays open', () => {
      const VARIANT_LIST_URL = '/api/backend/ScenarioVariants?groupId=group-1';
      const navigationService = TestBed.inject(NavigationService) as any;
      const captured = expectRequestToFail(VARIANT_LIST_URL);

      httpMock.expectOne(VARIANT_LIST_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(navigationService.navigateToError).not.toHaveBeenCalled();
      expect(captured.status).toBe(SERVER_ERROR.status);
    });

    it('passes a 500 of the shifts of a key through, so the panel shows its failed state and the dialog stays open', () => {
      const VARIANT_SHIFTS_URL = '/api/backend/ScenarioVariants/variant-1/Shifts';
      const navigationService = TestBed.inject(NavigationService) as any;
      const captured = expectRequestToFail(VARIANT_SHIFTS_URL);
      workplaceStateService.isDirty = true;

      httpMock.expectOne(VARIANT_SHIFTS_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(navigationService.navigateToError).not.toHaveBeenCalled();
      expect(workplaceStateService.isDirty).toBe(true);
      expect(captured.status).toBe(SERVER_ERROR.status);
    });

    it.each([BAD_REQUEST, NOT_FOUND, CONFLICT])('leaves a $status on a new scenario to the dialog, which explains it inline', (response) => {
      const SCENARIOS_URL = '/api/backend/AnalyseScenarios';
      const captured: { status: number | null } = { status: null };
      httpClient.post(SCENARIOS_URL, {}).subscribe({
        error: (error: HttpErrorResponse) => {
          captured.status = error.status;
        },
      });

      httpMock.expectOne(SCENARIOS_URL).flush(null, response);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(response.status);
    });

    it('still reports a server failure of a new scenario', () => {
      const SCENARIOS_URL = '/api/backend/AnalyseScenarios';
      httpClient.post(SCENARIOS_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(SCENARIOS_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
    });

    it('does not take the pass-through of a new scenario to other scenario writes', () => {
      const REJECT_URL = '/api/backend/AnalyseScenarios/scenario-1/Reject';
      httpClient.post(REJECT_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(REJECT_URL).flush(null, BAD_REQUEST);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
    });

    it('explains a frozen key on a shift save in the language of the user, not with the English detail', () => {
      const SHIFT_URL = '/api/backend/Shifts/';
      const captured: { status: number | null } = { status: null };
      httpClient.put(SHIFT_URL, {}).subscribe({
        error: (error: HttpErrorResponse) => {
          captured.status = error.status;
        },
      });

      httpMock
        .expectOne(SHIFT_URL)
        .flush({ detail: 'English detail', errorCode: 'SCENARIO_VARIANT_IN_USE' }, CONFLICT);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith('scenarioVariant.error.inUse', 'scenario-variant-refused');
      expect(captured.status).toBe(CONFLICT.status);
    });

    it('explains a refused end date once and keeps the unsaved changes', () => {
      const SHIFT_URL = '/api/backend/Shifts/';
      workplaceStateService.isDirty = true;
      httpClient.put(SHIFT_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(SHIFT_URL).flush({ detail: 'English detail', errorCode: 'SHIFT_END_DATE_REFUSED' }, CONFLICT);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith('shift.edit-shift.main.until-refused', 'shift-end-date-refused');
      expect(workplaceStateService.isDirty).toBe(true);
    });

    it('explains a refused move reversal in the user\'s language', () => {
      const REVERSE_URL = '/api/backend/Recovery/Works/work-1/ReverseMove';
      httpClient.post(REVERSE_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(REVERSE_URL).flush({ detail: 'English detail', errorCode: 'MOVE_MOVED_ON' }, BAD_REQUEST);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith('schedule.move-reversal.moved-on', 'move-reversal-refused');
    });

    it('explains a refused reset once in the user language', () => {
      const RESET_URL = '/api/backend/Shifts/Cuts/Reset';
      httpClient.post(RESET_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(RESET_URL).flush({ detail: 'English detail', errorCode: 'SHIFT_RESET_REFUSED' }, CONFLICT);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith('shift.cut-shift.reset-refused', 'shift-reset-refused');
    });

    it('explains the refused delete of a stand-in with its name and number of services, once', () => {
      const DELETE_URL = '/api/backend/Clients/stand-in-1';
      const translateService = TestBed.inject(TranslateService) as unknown as { instant: ReturnType<typeof vi.fn> };
      httpClient.delete(DELETE_URL).subscribe({ error: () => undefined });

      httpMock
        .expectOne(DELETE_URL)
        .flush({ detail: 'English detail', errorCode: 'STAND_IN_HAS_WORKS', standInName: 'Messe 1', workCount: 4 }, CONFLICT);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith('address.delete.standInHasWorks', 'stand-in-delete-refused');
      expect(translateService.instant).toHaveBeenCalledWith('address.delete.standInHasWorks', { name: 'Messe 1', count: 4 });
    });

    it('keeps the unsaved changes when a key refuses a shift save, the user may still save them elsewhere', () => {
      const SHIFT_URL = '/api/backend/Shifts/';
      workplaceStateService.isDirty = true;
      httpClient.put(SHIFT_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(SHIFT_URL).flush({ errorCode: 'SCENARIO_VARIANT_IN_USE' }, CONFLICT);

      expect(workplaceStateService.isDirty).toBe(true);
    });

    it.each([BAD_REQUEST, NOT_FOUND, CONFLICT])('keeps the unsaved changes on a $status of a variant endpoint', (response) => {
      workplaceStateService.isDirty = true;
      expectRequestToFail(VARIANT_URL);

      httpMock.expectOne(VARIANT_URL).flush(null, response);

      expect(workplaceStateService.isDirty).toBe(true);
    });

    describe('a cut of a key the server refuses as invalid', () => {
      const BATCH_URL = '/api/backend/Shifts/Cuts/Batch';
      const RESET_URL = '/api/backend/Shifts/Cuts/Reset';
      const REFUSAL = { detail: "A shift in a variant must lie inside the variant's period" };
      const SHIFT_REFUSED_KEY = 'scenarioVariant.error.shiftRefused';
      const batchOf = (analyseToken?: string) => ({ operations: [{ type: 'CREATE', data: { analyseToken } }] });

      it('explains a refused batch by the token of its operations, also after variant mode ended', () => {
        workplaceStateService.isDirty = true;
        httpClient.post(BATCH_URL, batchOf('key-token')).subscribe({ error: () => undefined });

        httpMock.expectOne(BATCH_URL).flush(REFUSAL, BAD_REQUEST);

        expect(toastShowService.showError).toHaveBeenCalledTimes(1);
        expect(toastShowService.showError).toHaveBeenCalledWith(SHIFT_REFUSED_KEY, 'scenario-variant-refused');
        expect(workplaceStateService.isDirty).toBe(true);
      });

      it('explains a refused reset in variant mode, its body carries no token', () => {
        variantMode = true;
        workplaceStateService.isDirty = true;
        httpClient.post(RESET_URL, { originalId: 'shift-1' }).subscribe({ error: () => undefined });

        httpMock.expectOne(RESET_URL).flush(REFUSAL, BAD_REQUEST);

        expect(toastShowService.showError).toHaveBeenCalledTimes(1);
        expect(toastShowService.showError).toHaveBeenCalledWith(SHIFT_REFUSED_KEY, 'scenario-variant-refused');
        expect(workplaceStateService.isDirty).toBe(true);
      });

      it.each([
        ['batch', BATCH_URL, batchOf()],
        ['reset', RESET_URL, { originalId: 'shift-1' }],
      ])('leaves a refused %s of a real shift to the generic handling', (_name, url, body) => {
        workplaceStateService.isDirty = true;
        httpClient.post(url, body).subscribe({ error: () => undefined });

        httpMock.expectOne(url).flush(REFUSAL, BAD_REQUEST);

        expect(toastShowService.showError).not.toHaveBeenCalledWith(SHIFT_REFUSED_KEY, 'scenario-variant-refused');
        expect(workplaceStateService.isDirty).toBe(false);
      });
    });

    describe('a shift of a key the server refuses as invalid', () => {
      const SHIFT_URL = '/api/backend/Shifts/';
      const SHIFT_REFUSED_KEY = 'scenarioVariant.error.shiftRefused';
      const KEY_SHIFT = { name: 'Night care', analyseToken: 'key-token' };
      const REFUSAL = { detail: "A shift in a variant must lie inside the variant's period" };

      it.each(['post', 'put'] as const)('explains a refused %s in the language of the user', async (method) => {
        const captured: { status?: number } = {};
        httpClient[method](SHIFT_URL, KEY_SHIFT).subscribe({
          error: (error: HttpErrorResponse) => {
            captured.status = error.status;
          },
        });

        httpMock.expectOne(SHIFT_URL).flush(REFUSAL, BAD_REQUEST);
        await Promise.resolve();

        expect(toastShowService.showError).toHaveBeenCalledTimes(1);
        expect(toastShowService.showError).toHaveBeenCalledWith(SHIFT_REFUSED_KEY, 'scenario-variant-refused');
        expect(captured.status).toBe(BAD_REQUEST.status);
      });

      it('keeps the unsaved changes, what the user typed is still on the form', () => {
        workplaceStateService.isDirty = true;
        httpClient.post(SHIFT_URL, KEY_SHIFT).subscribe({ error: () => undefined });

        httpMock.expectOne(SHIFT_URL).flush(REFUSAL, BAD_REQUEST);

        expect(workplaceStateService.isDirty).toBe(true);
      });

      it('leaves a refused real shift to the generic handling', () => {
        workplaceStateService.isDirty = true;
        httpClient.post(SHIFT_URL, { name: 'Night care' }).subscribe({ error: () => undefined });

        httpMock.expectOne(SHIFT_URL).flush(REFUSAL, BAD_REQUEST);

        expect(toastShowService.showError).not.toHaveBeenCalledWith(SHIFT_REFUSED_KEY, 'scenario-variant-refused');
        expect(workplaceStateService.isDirty).toBe(false);
      });

      it('leaves a server failure of a key shift to the generic handling', () => {
        workplaceStateService.isDirty = true;
        httpClient.post(SHIFT_URL, KEY_SHIFT).subscribe({ error: () => undefined });

        httpMock.expectOne(SHIFT_URL).flush(REFUSAL, SERVER_ERROR);

        expect(toastShowService.showError).not.toHaveBeenCalledWith(SHIFT_REFUSED_KEY, 'scenario-variant-refused');
        expect(workplaceStateService.isDirty).toBe(false);
      });
    });

    it('still turns the spinner off when a key refuses a save', () => {
      const SHIFT_URL = '/api/backend/Shifts/';
      httpClient.put(SHIFT_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(SHIFT_URL).flush({ errorCode: 'SCENARIO_VARIANT_IN_USE' }, CONFLICT);

      expect(workplaceStateService.showProgressSpinner).toHaveBeenCalledWith(false);
    });

    it('still drops the unsaved changes on a 500 of a variant endpoint', () => {
      workplaceStateService.isDirty = true;
      expectRequestToFail(VARIANT_URL);

      httpMock.expectOne(VARIANT_URL).flush(null, SERVER_ERROR);

      expect(workplaceStateService.isDirty).toBe(false);
    });

    it('still shows the generic toast for a 500 on a variant endpoint', () => {
      const captured = expectRequestToFail(VARIANT_URL);

      httpMock.expectOne(VARIANT_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(SERVER_ERROR.status);
    });
  });

  describe('klacksy learning pass-through (component already shows its own toast)', () => {
    it('does not show a generic toast for a 409 on a learning path', () => {
      const captured = expectRequestToFail(KLACKSY_LEARNING_PHRASE_URL);

      const req = httpMock.expectOne(KLACKSY_LEARNING_PHRASE_URL);
      req.flush(null, CONFLICT);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(CONFLICT.status);
    });

    it('still shows the generic toast for a 500 on the same learning path', () => {
      const captured = expectRequestToFail(KLACKSY_LEARNING_PHRASE_URL);

      const req = httpMock.expectOne(KLACKSY_LEARNING_PHRASE_URL);
      req.flush(null, SERVER_ERROR);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(SERVER_ERROR.status);
    });

    it('still shows the generic toast for a 409 on an unrelated path', () => {
      const captured = expectRequestToFail(API_REQUEST_URL);

      const req = httpMock.expectOne(API_REQUEST_URL);
      req.flush(null, CONFLICT);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(captured.status).toBe(CONFLICT.status);
    });
  });

  describe('refused work booking (structured 409)', () => {
    const bookWork = (): { status: number | null } => {
      const captured: { status: number | null } = { status: null };
      httpClient.post(WORKS_URL, WORK_BOOKING_BODY).subscribe({
        error: (error: HttpErrorResponse) => {
          captured.status = error.status;
        },
      });
      return captured;
    };

    it('shows the one localized sentence instead of the generic conflict toast', () => {
      const captured = bookWork();

      httpMock.expectOne(WORKS_URL).flush(
        { detail: 'Work blocked: client 123', errorCode: WORK_CONFLICT.ERROR_CODES.BLOCKED },
        CONFLICT,
      );

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith(WORK_CONFLICT_MESSAGE, WORK_CONFLICT.TOAST_NAME);
      expect(captured.status).toBe(CONFLICT.status);
    });

    it('hands the employee and the shift of the request to the message builder', () => {
      const workConflictMessageService = TestBed.inject(WorkConflictMessageService) as any;
      bookWork();

      httpMock.expectOne(WORKS_URL).flush({ errorCode: WORK_CONFLICT.ERROR_CODES.SPORADIC_DAY_FULL }, CONFLICT);

      expect(workConflictMessageService.buildMessage).toHaveBeenCalledWith(
        expect.objectContaining({ status: CONFLICT.status }),
        WORK_BOOKING_TARGET,
      );
    });

    it('keeps the generic toast for a 409 without a work-conflict error code', () => {
      bookWork();

      httpMock.expectOne(WORKS_URL).flush({ detail: 'something else' }, CONFLICT);

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(shownWorkConflictMessage()).toBe(false);
    });
  });

  describe('refused work booking (structured 400)', () => {
    const bookWork = (): { status: number | null } => {
      const captured: { status: number | null } = { status: null };
      httpClient.post(WORKS_URL, WORK_BOOKING_BODY).subscribe({
        error: (error: HttpErrorResponse) => {
          captured.status = error.status;
        },
      });
      return captured;
    };

    it('shows the localized sentence for a known refusal code and still fails the request with 400', () => {
      const captured = bookWork();

      httpMock.expectOne(WORKS_URL).flush(
        { detail: 'Day 2027-03-10 is sealed and cannot be modified.', errorCode: WORK_CONFLICT.REFUSAL_CODES.DAY_SEALED },
        BAD_REQUEST,
      );

      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith(WORK_CONFLICT_MESSAGE, WORK_CONFLICT.TOAST_NAME);
      expect(captured.status).toBe(BAD_REQUEST.status);
    });

    it('hands the employee and the shift of the request to the message builder', () => {
      const workConflictMessageService = TestBed.inject(WorkConflictMessageService) as any;
      bookWork();

      httpMock.expectOne(WORKS_URL).flush({ errorCode: WORK_CONFLICT.REFUSAL_CODES.OUTSIDE_MEMBERSHIP_PERIOD }, BAD_REQUEST);

      expect(workConflictMessageService.buildMessage).toHaveBeenCalledWith(
        expect.objectContaining({ status: BAD_REQUEST.status }),
        WORK_BOOKING_TARGET,
      );
    });

    it('keeps the generic toast for a 400 with an unknown code', () => {
      bookWork();

      httpMock.expectOne(WORKS_URL).flush({ detail: 'something else', errorCode: 'SOMETHING_NEW' }, BAD_REQUEST);

      expect(shownWorkConflictMessage()).toBe(false);
    });

    it('keeps the generic toast for a 400 without a code', () => {
      bookWork();

      httpMock.expectOne(WORKS_URL).flush({ detail: 'Day 2027-03-10 is sealed and cannot be modified.' }, BAD_REQUEST);

      expect(shownWorkConflictMessage()).toBe(false);
    });

    it('keeps the generic toast when the builder has no sentence for the known code', () => {
      const workConflictMessageService = TestBed.inject(WorkConflictMessageService) as any;
      workConflictMessageService.buildMessage.mockReturnValueOnce(null);
      bookWork();

      httpMock.expectOne(WORKS_URL).flush({ errorCode: WORK_CONFLICT.REFUSAL_CODES.OUTSIDE_GROUP_PERIOD }, BAD_REQUEST);

      expect(shownWorkConflictMessage()).toBe(false);
    });
  });

  describe('"Why? Ask Klacksy" on a refused single booking', () => {
    const send = (method: 'POST' | 'PUT', url: string): void => {
      httpClient.request(method, url, { body: WORK_BOOKING_BODY }).subscribe({ error: () => undefined });
    };

    const withResolvableSubject = (): any => {
      const workConflictMessageService = TestBed.inject(WorkConflictMessageService) as any;
      workConflictMessageService.resolveDiagnosisSubject.mockReturnValue(WORK_REFUSAL_SUBJECT);
      return workConflictMessageService;
    };

    it('adds the action to the toast of a single booking whose person, day and shift are known', () => {
      const workConflictMessageService = withResolvableSubject();
      const workRefusalExplain = TestBed.inject(WorkRefusalExplainService) as any;
      send('POST', WORKS_URL);

      httpMock.expectOne(WORKS_URL).flush({ errorCode: WORK_CONFLICT.REFUSAL_CODES.DAY_SEALED }, BAD_REQUEST);

      expect(workConflictMessageService.resolveDiagnosisSubject).toHaveBeenCalledWith(
        expect.objectContaining({ status: BAD_REQUEST.status }),
        WORK_BOOKING_TARGET,
      );
      expect(workRefusalExplain.buildAskAction).toHaveBeenCalledWith(WORK_REFUSAL_SUBJECT);
      expect(toastShowService.showError).toHaveBeenCalledWith(
        WORK_CONFLICT_MESSAGE, WORK_CONFLICT.TOAST_NAME, { actions: [ASK_KLACKSY_ACTION] });
    });

    it('offers no action for a booking refused inside a scenario (the diagnosis reads the main plan)', () => {
      const workConflictMessageService = withResolvableSubject();
      httpClient
        .post(WORKS_URL, { ...WORK_BOOKING_BODY, analyseToken: 'scenario-token' })
        .subscribe({ error: () => undefined });

      httpMock.expectOne(WORKS_URL).flush({ errorCode: WORK_CONFLICT.REFUSAL_CODES.DAY_SEALED }, BAD_REQUEST);

      expect(workConflictMessageService.resolveDiagnosisSubject).not.toHaveBeenCalled();
      expect(toastShowService.showError).toHaveBeenCalledWith(WORK_CONFLICT_MESSAGE, WORK_CONFLICT.TOAST_NAME);
    });

    it('keeps the toast without action when the subject cannot be resolved', () => {
      const workRefusalExplain = TestBed.inject(WorkRefusalExplainService) as any;
      send('POST', WORKS_URL);

      httpMock.expectOne(WORKS_URL).flush({ errorCode: WORK_CONFLICT.ERROR_CODES.BLOCKED }, CONFLICT);

      expect(workRefusalExplain.buildAskAction).not.toHaveBeenCalled();
      expect(toastShowService.showError).toHaveBeenCalledWith(
        WORK_CONFLICT_MESSAGE, WORK_CONFLICT.TOAST_NAME);
    });

    it('keeps the toast without action when the explain service offers none', () => {
      withResolvableSubject();
      const workRefusalExplain = TestBed.inject(WorkRefusalExplainService) as any;
      workRefusalExplain.buildAskAction.mockReturnValueOnce(null);
      send('POST', WORKS_URL);

      httpMock.expectOne(WORKS_URL).flush({ errorCode: WORK_CONFLICT.REFUSAL_CODES.DAY_SEALED }, BAD_REQUEST);

      expect(toastShowService.showError).toHaveBeenCalledWith(
        WORK_CONFLICT_MESSAGE, WORK_CONFLICT.TOAST_NAME);
    });

    it.each([
      { method: 'POST' as const, url: BULK_WORKS_URL },
      { method: 'POST' as const, url: REASSIGN_WORK_URL },
      { method: 'PUT' as const, url: WORKS_URL },
    ])('offers no action for $method $url even when the ids are known', ({ method, url }) => {
      const workConflictMessageService = withResolvableSubject();
      send(method, url);

      httpMock.expectOne(url).flush({ errorCode: WORK_CONFLICT.ERROR_CODES.BLOCKED }, CONFLICT);

      expect(workConflictMessageService.resolveDiagnosisSubject).not.toHaveBeenCalled();
      expect(toastShowService.showError).toHaveBeenCalledWith(
        WORK_CONFLICT_MESSAGE, WORK_CONFLICT.TOAST_NAME);
    });
  });

  describe('client import pass-through (the import page shows its own errors and keeps its state)', () => {
    it.each([BAD_REQUEST, CONFLICT, PAYLOAD_TOO_LARGE, TOO_MANY_REQUESTS, SERVER_ERROR])(
      'neither toasts nor navigates to the error page for a $status',
      (response) => {
        const navigationService = TestBed.inject(NavigationService) as any;
        const captured = expectRequestToFail(CLIENT_IMPORT_PARSE_URL);

        httpMock.expectOne(CLIENT_IMPORT_PARSE_URL).flush({ code: 'file-empty' }, response);

        expect(toastShowService.showError).not.toHaveBeenCalled();
        expect(navigationService.navigateToError).not.toHaveBeenCalled();
        expect(captured.status).toBe(response.status);
      },
    );
  });

  describe('geo services pass-through (callers fail closed and offer a retry)', () => {
    it.each(
      GEO_SERVICES_URLS.flatMap((url) =>
        [BAD_REQUEST, TOO_MANY_REQUESTS, SERVER_ERROR].map((response) => ({ url, ...response })),
      ),
    )('neither toasts nor navigates to the error page for a $status on $url', ({ url, status, statusText }) => {
      const navigationService = TestBed.inject(NavigationService) as any;
      const captured = expectRequestToFail(url);

      httpMock.expectOne(url).flush(null, { status, statusText });

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(toastShowService.showInfo).not.toHaveBeenCalled();
      expect(navigationService.navigateToError).not.toHaveBeenCalled();
      expect(captured.status).toBe(status);
    });

    it.each(
      GEO_SERVICES_URLS.flatMap((url) =>
        [BAD_REQUEST, TOO_MANY_REQUESTS, SERVER_ERROR].map((response) => ({ url, ...response })),
      ),
    )('leaves the unsaved-changes flag and the spinner alone for a $status on $url', ({ url, status, statusText }) => {
      workplaceStateService.isDirty = true;
      expectRequestToFail(url);

      httpMock.expectOne(url).flush(null, { status, statusText });

      expect(workplaceStateService.isDirty).toBe(true);
      expect(workplaceStateService.showProgressSpinner).not.toHaveBeenCalled();
    });
  });

  describe('knowledge index sync status pass-through (background poll stops quietly)', () => {
    it.each(QUIET_POLL_FAILURE_RESPONSES)(
      'neither toasts nor navigates to the error page for a $status',
      (response) => {
        // Arrange
        const navigationService = TestBed.inject(NavigationService) as any;
        const captured = expectRequestToFail(KNOWLEDGE_INDEX_SYNC_STATUS_URL);

        // Act
        httpMock.expectOne(KNOWLEDGE_INDEX_SYNC_STATUS_URL).flush(null, response);

        // Assert
        expect(toastShowService.showError).not.toHaveBeenCalled();
        expect(toastShowService.showInfo).not.toHaveBeenCalled();
        expect(navigationService.navigateToError).not.toHaveBeenCalled();
        expect(captured.status).toBe(response.status);
      }
    );

    it.each(QUIET_POLL_FAILURE_RESPONSES)(
      'does not clear the unsaved-changes flag on a $status',
      (response) => {
        // Arrange
        workplaceStateService.isDirty = true;
        expectRequestToFail(KNOWLEDGE_INDEX_SYNC_STATUS_URL);

        // Act
        httpMock.expectOne(KNOWLEDGE_INDEX_SYNC_STATUS_URL).flush(null, response);

        // Assert
        expect(workplaceStateService.isDirty).toBe(true);
      }
    );
  });

  describe('autofill run presence pass-through (background read fails quietly)', () => {
    it.each(QUIET_POLL_FAILURE_RESPONSES)(
      'neither toasts, navigates to the error page nor clears the unsaved-changes flag for a $status',
      (response) => {
        // Arrange
        const navigationService = TestBed.inject(NavigationService) as any;
        workplaceStateService.isDirty = true;
        const captured = expectRequestToFail(AUTOFILL_RUNS_ACTIVE_URL);

        // Act
        httpMock.expectOne(AUTOFILL_RUNS_ACTIVE_URL).flush(null, response);

        // Assert
        expect(toastShowService.showError).not.toHaveBeenCalled();
        expect(toastShowService.showInfo).not.toHaveBeenCalled();
        expect(navigationService.navigateToError).not.toHaveBeenCalled();
        expect(workplaceStateService.isDirty).toBe(true);
        expect(captured.status).toBe(response.status);
      }
    );
  });

  describe('ERP import file list pass-through (polled list and page-handled file actions fail quietly)', () => {
    it.each([...QUIET_POLL_FAILURE_RESPONSES, BAD_REQUEST, CONFLICT])(
      'neither toasts, navigates to the error page nor clears the unsaved-changes flag for a $status',
      (response) => {
        // Arrange
        const navigationService = TestBed.inject(NavigationService) as any;
        workplaceStateService.isDirty = true;
        const captured = expectRequestToFail(ERP_IMPORT_FILES_URL);

        // Act
        httpMock.expectOne(ERP_IMPORT_FILES_URL).flush(null, response);

        // Assert
        expect(toastShowService.showError).not.toHaveBeenCalled();
        expect(toastShowService.showInfo).not.toHaveBeenCalled();
        expect(navigationService.navigateToError).not.toHaveBeenCalled();
        expect(workplaceStateService.isDirty).toBe(true);
        expect(captured.status).toBe(response.status);
      }
    );

    it('leaves a refused retry to the page instead of adding a generic toast', () => {
      // Arrange
      const captured: { status: number | null } = { status: null };
      httpClient.post(ERP_IMPORT_FILE_RETRY_URL, null).subscribe({ error: (error: HttpErrorResponse) => (captured.status = error.status) });

      // Act
      httpMock.expectOne(ERP_IMPORT_FILE_RETRY_URL).flush(null, CONFLICT);

      // Assert
      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(CONFLICT.status);
    });

    it('leaves a rejected upload to the page so it can show the backend validation message', () => {
      // Arrange
      const captured: { status: number | null } = { status: null };
      httpClient.post(ERP_IMPORT_FILES_URL, new FormData()).subscribe({ error: (error: HttpErrorResponse) => (captured.status = error.status) });

      // Act
      httpMock.expectOne(ERP_IMPORT_FILES_URL).flush('File must not be empty.', BAD_REQUEST);

      // Assert
      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(BAD_REQUEST.status);
    });

    it('leaves a failed folder load to the page, which reports it once itself', () => {
      // Arrange
      const captured = expectRequestToFail(ERP_DROP_FOLDER_URL);

      // Act
      httpMock.expectOne(ERP_DROP_FOLDER_URL).flush(null, SERVER_ERROR);

      // Assert
      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(toastShowService.showInfo).not.toHaveBeenCalled();
      expect(captured.status).toBe(SERVER_ERROR.status);
    });
  });

  describe('seal and confirm refusals (the page shows the backend reason itself)', () => {
    it('leaves a refused period seal (409) to the page instead of adding a second toast', () => {
      const captured: { status: number | null } = { status: null };
      httpClient.post(SEAL_PERIOD_URL, {}).subscribe({ error: (error: HttpErrorResponse) => (captured.status = error.status) });

      httpMock.expectOne(SEAL_PERIOD_URL).flush({ errorCode: 'PERIOD_UNSEALED_WORKS' }, CONFLICT);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(CONFLICT.status);
    });

    it('still shows the generic toast for a 500 on the seal endpoint', () => {
      httpClient.post(SEAL_PERIOD_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(SEAL_PERIOD_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).toHaveBeenCalled();
    });

    it('leaves a refused confirmation of a service that has not ended (400) to the schedule', () => {
      const captured: { status: number | null } = { status: null };
      httpClient.post(CONFIRM_WORK_URL, {}).subscribe({ error: (error: HttpErrorResponse) => (captured.status = error.status) });

      httpMock.expectOne(CONFIRM_WORK_URL).flush({ detail: 'The service has not ended yet' }, BAD_REQUEST);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(BAD_REQUEST.status);
    });

    it('keeps the generic toast for a server error on the confirmation', () => {
      httpClient.post(CONFIRM_WORK_URL, {}).subscribe({ error: () => undefined });

      httpMock.expectOne(CONFIRM_WORK_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).toHaveBeenCalled();
    });
  });

  describe('engine upgrade pass-through (the updates card reports every refusal itself)', () => {
    it.each([CONFLICT, FORBIDDEN, SERVER_ERROR])('neither toasts nor clears the unsaved-changes flag for a $status', (response) => {
      // Arrange
      workplaceStateService.isDirty = true;
      const captured: { status: number | null } = { status: null };
      httpClient.post(ENGINE_UPGRADE_URL, null).subscribe({ error: (error: HttpErrorResponse) => (captured.status = error.status) });

      // Act
      httpMock.expectOne(ENGINE_UPGRADE_URL).flush(null, response);

      // Assert
      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(workplaceStateService.isDirty).toBe(true);
      expect(captured.status).toBe(response.status);
    });
  });

  describe('MCP endpoint pass-through (the AI tool connections card reports a failed address itself)', () => {
    it.each([FORBIDDEN, SERVER_ERROR])('neither toasts nor clears the unsaved-changes flag for a $status', (response) => {
      // Arrange
      workplaceStateService.isDirty = true;
      const captured = expectRequestToFail(MCP_ENDPOINT_URL);

      // Act
      httpMock.expectOne(MCP_ENDPOINT_URL).flush(null, response);

      // Assert
      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(workplaceStateService.isDirty).toBe(true);
      expect(captured.status).toBe(response.status);
    });
  });

  describe('explain offer state pass-through (background read fails quietly)', () => {
    it.each([...QUIET_POLL_FAILURE_RESPONSES, BAD_REQUEST])(
      'neither toasts, navigates to the error page nor clears the unsaved-changes flag for a $status',
      (response) => {
        // Arrange
        const navigationService = TestBed.inject(NavigationService) as any;
        workplaceStateService.isDirty = true;
        const captured = expectRequestToFail(EXPLAIN_OFFER_STATE_URL);

        // Act
        httpMock.expectOne(EXPLAIN_OFFER_STATE_URL).flush(null, response);

        // Assert
        expect(toastShowService.showError).not.toHaveBeenCalled();
        expect(toastShowService.showInfo).not.toHaveBeenCalled();
        expect(navigationService.navigateToError).not.toHaveBeenCalled();
        expect(workplaceStateService.isDirty).toBe(true);
        expect(captured.status).toBe(response.status);
      }
    );
  });

  describe('unsaved changes during a backend outage', () => {
    it.each(GATEWAY_FAILURE_RESPONSES)('keeps the unsaved-changes flag on a $status from the own API', (response) => {
      workplaceStateService.isDirty = true;
      expectRequestToFail(API_REQUEST_URL);

      httpMock.expectOne(API_REQUEST_URL).flush(null, response);

      expect(workplaceStateService.isDirty).toBe(true);
    });

    it('keeps the unsaved-changes flag when the connection itself fails', () => {
      workplaceStateService.isDirty = true;
      expectRequestToFail(API_REQUEST_URL);

      httpMock.expectOne(API_REQUEST_URL).error(new ProgressEvent('error'));

      expect(workplaceStateService.isDirty).toBe(true);
    });

    it('still clears the unsaved-changes flag on a genuine application error', () => {
      workplaceStateService.isDirty = true;
      expectRequestToFail(API_REQUEST_URL);

      httpMock.expectOne(API_REQUEST_URL).flush(null, NOT_FOUND);

      expect(workplaceStateService.isDirty).toBe(false);
    });
  });

  describe('validation errors', () => {
    it('shows the translated field error with all its messages as the toast text', () => {
      const translateService = TestBed.inject(TranslateService) as unknown as { instant: ReturnType<typeof vi.fn> };
      expectRequestToFail(API_REQUEST_URL);

      httpMock
        .expectOne(API_REQUEST_URL)
        .flush({ title: 'Bad Request', errors: { FirstName: ['required', 'too short'] } }, BAD_REQUEST);

      expect(translateService.instant).toHaveBeenCalledWith('HTTP_ERROR_VALIDATION', {
        field: 'FirstName',
        messages: 'required too short',
      });
      expect(toastShowService.showError).toHaveBeenCalledWith('HTTP_ERROR_VALIDATION', 'HTTP_ERROR_VALIDATION');
    });
  });

  describe('own-admin setup pass-through (the setup page shows its errors inline)', () => {
    it.each([
      { body: registrationRejection([ACCOUNT_REGISTRATION_REASONS.PASSWORD_TOO_SHORT]), ...BAD_REQUEST },
      { body: { title: 'Bad Request', errors: { FirstName: ['required'] } }, ...BAD_REQUEST },
      { body: { title: 'Conflict' }, ...CONFLICT },
    ])('neither toasts nor navigates for a $status', ({ body, status, statusText }) => {
      const navigationService = TestBed.inject(NavigationService) as any;
      const captured = expectRequestToFail(SETUP_COMPLETE_OWN_ADMIN_URL);

      httpMock.expectOne(SETUP_COMPLETE_OWN_ADMIN_URL).flush(body, { status, statusText });

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(toastShowService.showInfo).not.toHaveBeenCalled();
      expect(navigationService.navigateToError).not.toHaveBeenCalled();
      expect(captured.status).toBe(status);
    });

    it('passes a rolled-back 500 through so the form stays and shows the error inline', () => {
      const navigationService = TestBed.inject(NavigationService) as any;
      const captured = expectRequestToFail(SETUP_COMPLETE_OWN_ADMIN_URL);

      httpMock.expectOne(SETUP_COMPLETE_OWN_ADMIN_URL).flush(null, SERVER_ERROR);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(navigationService.navigateToError).not.toHaveBeenCalled();
      expect(captured.status).toBe(SERVER_ERROR.status);
    });

    it.each([NOT_FOUND, SERVER_ERROR])('passes a failed status read ($status) through without toast or error page', (failure) => {
      const navigationService = TestBed.inject(NavigationService) as any;
      const captured = expectRequestToFail(SETUP_STATUS_URL);

      httpMock.expectOne(SETUP_STATUS_URL).flush(null, failure);

      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(toastShowService.showInfo).not.toHaveBeenCalled();
      expect(navigationService.navigateToError).not.toHaveBeenCalled();
      expect(captured.status).toBe(failure.status);
    });
  });

  describe('rejected registration in the user administration', () => {
    it('lists the translated reasons under the generic message', () => {
      const captured = expectRequestToFail(REGISTER_USER_URL);

      httpMock
        .expectOne(REGISTER_USER_URL)
        .flush(
          registrationRejection([
            ACCOUNT_REGISTRATION_REASONS.PASSWORD_REQUIRES_DIGIT,
            ACCOUNT_REGISTRATION_REASONS.DUPLICATE_EMAIL,
            'SomethingNewFromIdentity',
          ]),
          BAD_REQUEST
        );

      expect(toastShowService.showInfo).toHaveBeenCalledWith(
        [
          DomainMessages.NOT_REGISTER,
          'accountRegistration.reason.PasswordRequiresDigit',
          'accountRegistration.reason.DuplicateEmail',
          UNKNOWN_REASON_KEY,
        ].join('\n'),
        REGISTRATION_TOAST_NAME
      );
      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(captured.status).toBe(BAD_REQUEST.status);
    });

    it('shows only the generic message when the 400 carries no rejection reasons', () => {
      expectRequestToFail(REGISTER_USER_URL);

      httpMock.expectOne(REGISTER_USER_URL).flush({ title: 'Bad Request' }, BAD_REQUEST);

      expect(toastShowService.showInfo).toHaveBeenCalledWith(DomainMessages.NOT_REGISTER, REGISTRATION_TOAST_NAME);
    });
  });

  describe('playground token limit', () => {
    const CHAT_URL = '/api/backend/assistant/chat/execute-function';
    const STATUS_URL = '/api/backend/Playground/Status';
    const LIMIT_PROBLEM = { title: 'Too Many Requests', status: 429, errorCode: PLAYGROUND_TOKEN_LIMIT_ERROR_CODE };

    it('shows the friendly limit message once and no generic error for a 429 with the limit code', () => {
      // Arrange
      const captured = expectRequestToFail(CHAT_URL);

      // Act
      httpMock.expectOne(CHAT_URL).flush(LIMIT_PROBLEM, TOO_MANY_REQUESTS);

      // Assert
      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith(
        PLAYGROUND_TOKEN_LIMIT_I18N_KEY,
        PLAYGROUND_TOKEN_LIMIT_ERROR_CODE
      );
      expect(captured.status).toBe(TOO_MANY_REQUESTS.status);
    });

    it('keeps the unsaved-changes flag and the spinner state for a 429 with the limit code', () => {
      // Arrange
      workplaceStateService.isDirty = true;
      expectRequestToFail(CHAT_URL);

      // Act
      httpMock.expectOne(CHAT_URL).flush(LIMIT_PROBLEM, TOO_MANY_REQUESTS);

      // Assert
      expect(workplaceStateService.isDirty).toBe(true);
      expect(workplaceStateService.showProgressSpinner).not.toHaveBeenCalled();
    });

    it.each([
      [FORBIDDEN, PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE, PLAYGROUND_FEATURE_BLOCKED_I18N_KEY],
      [BAD_REQUEST, PLAYGROUND_PROMPT_TOO_LONG_ERROR_CODE, PLAYGROUND_PROMPT_REJECTED_I18N_KEY],
    ])('shows the translated message and keeps the UI state for a %j problem with %s', (response, errorCode, i18nKey) => {
      // Arrange
      workplaceStateService.isDirty = true;
      const captured = expectRequestToFail(CHAT_URL);

      // Act
      httpMock.expectOne(CHAT_URL).flush({ status: response.status, errorCode }, response);

      // Assert
      expect(toastShowService.showError).toHaveBeenCalledTimes(1);
      expect(toastShowService.showError).toHaveBeenCalledWith(i18nKey, errorCode);
      expect(workplaceStateService.isDirty).toBe(true);
      expect(workplaceStateService.showProgressSpinner).not.toHaveBeenCalled();
      expect(captured.status).toBe(response.status);
    });

    it('resets the UI state when the playground code arrives with a different status', () => {
      // Arrange
      workplaceStateService.isDirty = true;
      expectRequestToFail(CHAT_URL);

      // Act
      httpMock.expectOne(CHAT_URL).flush({ errorCode: PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE }, BAD_REQUEST);

      // Assert
      expect(workplaceStateService.isDirty).toBe(false);
    });

    it('does not mistake a 429 without the limit code for the playground limit', () => {
      // Arrange
      expectRequestToFail(CHAT_URL);

      // Act
      httpMock.expectOne(CHAT_URL).flush({ title: 'Too Many Requests' }, TOO_MANY_REQUESTS);

      // Assert
      expect(toastShowService.showError).not.toHaveBeenCalledWith(
        PLAYGROUND_TOKEN_LIMIT_I18N_KEY,
        PLAYGROUND_TOKEN_LIMIT_ERROR_CODE
      );
    });

    it.each([NOT_FOUND, SERVER_ERROR])('keeps the startup status read quiet for a $status', (response) => {
      // Arrange
      workplaceStateService.isDirty = true;
      const captured = expectRequestToFail(STATUS_URL);

      // Act
      httpMock.expectOne(STATUS_URL).flush(null, response);

      // Assert
      expect(toastShowService.showError).not.toHaveBeenCalled();
      expect(workplaceStateService.isDirty).toBe(true);
      expect(captured.status).toBe(response.status);
    });
  });
});
