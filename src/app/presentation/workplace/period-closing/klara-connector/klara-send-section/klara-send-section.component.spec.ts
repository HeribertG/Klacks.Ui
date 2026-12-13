// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { KlaraSendSectionComponent } from './klara-send-section.component';
import { KlaraConnectorService } from 'src/app/domain/services/period-closing/klara-connector.service';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { ModalService } from 'src/app/presentation/modal/modal.service';
import { KlaraLineBlockReason } from 'src/app/domain/models/period-closing/klara/klara-line-block-reason';
import { KlaraSendLineOutcome } from 'src/app/domain/models/period-closing/klara/klara-send-line-outcome';
import { KLARA_CONNECTOR_ERROR_CODES } from 'src/app/domain/models/period-closing/klara/klara-connector-error-codes';
import {
  klaraPreview,
  klaraPreviewLine,
  klaraSendLineResult,
  klaraSendResult,
} from 'src/app/shared/testing/klara-connector.testing';

interface ConfirmOptions {
  onConfirm: () => void;
  message: string;
}

describe('KlaraSendSectionComponent', () => {
  let fixture: ComponentFixture<KlaraSendSectionComponent>;
  let component: KlaraSendSectionComponent;
  let klara: { previewMonth: ReturnType<typeof vi.fn>; send: ReturnType<typeof vi.fn> };
  let toast: { showError: ReturnType<typeof vi.fn> };
  let modal: { openModal: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    klara = { previewMonth: vi.fn(), send: vi.fn() };
    toast = { showError: vi.fn() };
    modal = { openModal: vi.fn() };
    TestBed.configureTestingModule({
      imports: [KlaraSendSectionComponent, TranslateModule.forRoot()],
      providers: [
        { provide: KlaraConnectorService, useValue: klara },
        { provide: ToastShowService, useValue: toast },
        { provide: ModalService, useValue: modal },
      ],
    });
    fixture = TestBed.createComponent(KlaraSendSectionComponent);
    fixture.componentRef.setInput('configured', true);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const confirmOptions = (): ConfirmOptions => modal.openModal.mock.calls[0][0] as ConfirmOptions;

  it('shows the dry run lines, blocked ones with their reason', () => {
    klara.previewMonth.mockReturnValue(
      of(
        klaraPreview({
          lines: [
            klaraPreviewLine(),
            klaraPreviewLine({ clientId: 'client-2', blockReason: KlaraLineBlockReason.EmployeeNotFound }),
          ],
        }),
      ),
    );

    component.runPreview();
    fixture.detectChanges();

    expect(klara.previewMonth).toHaveBeenCalledWith(component.month());
    expect(component.sendableLines().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('klara.blockReason.EmployeeNotFound');
  });

  it('sends nothing without the explicit confirmation', () => {
    klara.previewMonth.mockReturnValue(of(klaraPreview()));
    component.runPreview();

    component.requestSend();

    expect(modal.openModal).toHaveBeenCalledTimes(1);
    expect(klara.send).not.toHaveBeenCalled();
  });

  it('sends after the confirmation and shows the result per line', () => {
    const preview = klaraPreview();
    klara.previewMonth.mockReturnValue(of(preview));
    klara.send.mockReturnValue(of({ result: klaraSendResult(), failureKey: null }));
    component.runPreview();

    component.requestSend();
    confirmOptions().onConfirm();
    fixture.detectChanges();

    expect(klara.send).toHaveBeenCalledWith(preview);
    expect(component.preview()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('klara.outcome.Sent');
  });

  it('warns in the confirmation when the CSV list was already exported', () => {
    klara.previewMonth.mockReturnValue(of(klaraPreview({ lines: [klaraPreviewLine({ csvListAlreadyExported: true })] })));
    component.runPreview();

    component.requestSend();

    expect(component.csvExportedCount()).toBe(1);
    expect(confirmOptions().message).toContain('klara.send.confirmCsvWarning');
  });

  it('cannot send an incomplete month', () => {
    klara.previewMonth.mockReturnValue(of(klaraPreview({ isComplete: false, canSend: false, runId: null, lines: [] })));
    component.runPreview();

    component.requestSend();

    expect(component.canSend()).toBe(false);
    expect(modal.openModal).not.toHaveBeenCalled();
  });

  it('shows a read-back result with its uncertain lines after a failed request', () => {
    klara.previewMonth.mockReturnValue(of(klaraPreview()));
    klara.send.mockReturnValue(
      of({
        result: klaraSendResult({ lines: [klaraSendLineResult({ outcome: KlaraSendLineOutcome.Uncertain })] }),
        failureKey: 'klara.error.unreachable',
      }),
    );
    component.runPreview();

    component.requestSend();
    confirmOptions().onConfirm();
    fixture.detectChanges();

    expect(component.uncertainCount()).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('klara.send.result.readBack');
  });

  it('reports a refused send and keeps the dry run', () => {
    klara.previewMonth.mockReturnValue(of(klaraPreview()));
    klara.send.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 409, error: { errorCode: KLARA_CONNECTOR_ERROR_CODES.previewExpired } }),
      ),
    );
    component.runPreview();

    component.requestSend();
    confirmOptions().onConfirm();

    expect(toast.showError).toHaveBeenCalledWith('klara.error.klaraPreviewExpired');
    expect(component.preview()).not.toBeNull();
    expect(component.busy()).toBe(false);
  });
});
