// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Sends one whole month to KLARA, manually and in two steps: the dry run (reading calls only; KLARA may create the
 * current payslip when it is read) lists every line per person with its block reason and marks lines whose KLARA CSV
 * list was already exported; sending needs an explicit confirmation and sends only the sendable lines of that dry run.
 * The result lists every line as Sent, Rejected, Uncertain or not sent. When the send request itself fails in a way
 * that may have posted lines, the run is read back from the server and shown with the failure.
 * @param configured - Whether the API key and the number field are set; without them nothing can be sent
 */

import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { ModalService } from 'src/app/presentation/modal/modal.service';
import { ModalType } from 'src/app/presentation/modal/modal-type.enum';
import { KlaraConnectorService } from 'src/app/domain/services/period-closing/klara-connector.service';
import { KlaraPreview } from 'src/app/domain/models/period-closing/klara/klara-preview';
import { KlaraPreviewLine } from 'src/app/domain/models/period-closing/klara/klara-preview-line';
import { KlaraSendOutcome } from 'src/app/domain/models/period-closing/klara/klara-send-outcome';
import { KlaraLineBlockReason } from 'src/app/domain/models/period-closing/klara/klara-line-block-reason';
import { KlaraSendLineOutcome } from 'src/app/domain/models/period-closing/klara/klara-send-line-outcome';
import { KlaraSendLineResult } from 'src/app/domain/models/period-closing/klara/klara-send-line-result';
import { PayrollExportBlocker } from 'src/app/domain/models/period-closing/payroll-export-blocker';
import { DomainMessages } from 'src/app/domain/constants/messages';
import { KLARA_CSV_FORMAT_KEY } from 'src/app/domain/constants/klara-connector.constants';
import { companyToday } from 'src/app/domain/helpers/calendar-date.helper';
import { CalendarDateToStringShort, CalendarPeriodToStringShort } from 'src/app/domain/helpers/date.helper';
import { klaraDefaultMonth, klaraErrorKey } from 'src/app/domain/helpers/klara-connector.helper';
import { PAYROLL_BLOCK_REASON_KEYS } from '../../exports-tab/payroll-export.constants';
import { klaraBlockReasonKey, klaraLedgerStateKey, klaraOutcomeKey, klaraUnitKey } from '../klara-connector-labels';

@Component({
  selector: 'app-klara-send-section',
  templateUrl: './klara-send-section.component.html',
  styleUrls: ['./klara-send-section.component.scss'],
  standalone: true,
  imports: [FormsModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KlaraSendSectionComponent {
  private klara = inject(KlaraConnectorService);
  private toast = inject(ToastShowService);
  private translate = inject(TranslateService);
  private modal = inject(ModalService);

  public configured = input.required<boolean>();

  public readonly csvFormat = KLARA_CSV_FORMAT_KEY;
  public month = signal<string>(klaraDefaultMonth(companyToday()));
  public busy = signal<boolean>(false);
  public preview = signal<KlaraPreview | null>(null);
  public outcome = signal<KlaraSendOutcome | null>(null);

  public sendableLines = computed<KlaraPreviewLine[]>(() =>
    (this.preview()?.lines ?? []).filter((l) => l.blockReason === KlaraLineBlockReason.None),
  );
  public csvExportedCount = computed<number>(() => this.sendableLines().filter((l) => l.csvListAlreadyExported).length);
  public canSend = computed<boolean>(() => {
    const preview = this.preview();
    return !this.busy() && preview !== null && preview.canSend && preview.runId !== null && this.sendableLines().length > 0;
  });
  public uncertainCount = computed<number>(() =>
    (this.outcome()?.result.lines ?? []).filter((l) => l.outcome === KlaraSendLineOutcome.Uncertain).length,
  );

  setMonth(value: string): void {
    this.month.set(value);
    this.preview.set(null);
    this.outcome.set(null);
  }

  runPreview(): void {
    this.preview.set(null);
    this.outcome.set(null);
    this.busy.set(true);
    this.klara.previewMonth(this.month()).subscribe({
      next: (preview) => {
        this.preview.set(preview);
        this.busy.set(false);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  requestSend(): void {
    const preview = this.preview();
    if (!preview || !this.canSend()) {
      return;
    }
    const persons = new Set(this.sendableLines().map((l) => l.clientId)).size;
    const csvWarning = this.csvExportedCount() > 0
      ? ' ' + this.translate.instant('klara.send.confirmCsvWarning', { count: this.csvExportedCount() })
      : '';
    this.modal.openModal({
      type: ModalType.Confirmation,
      title: this.translate.instant('klara.send.confirmTitle'),
      message: this.translate.instant('klara.send.confirmBody', {
        count: this.sendableLines().length,
        persons,
        period: this.formatPeriod(preview.fromDate, preview.untilDate),
      }) + csvWarning,
      confirmText: this.translate.instant('klara.send.confirmAction'),
      cancelText: this.translate.instant('klara.action.cancel'),
      onConfirm: () => this.send(preview),
    });
  }

  reset(): void {
    this.preview.set(null);
    this.outcome.set(null);
  }

  formatPeriod(from: string, until: string): string {
    return CalendarPeriodToStringShort(from, until, this.currentLanguage());
  }

  formatDate(value: string): string {
    return CalendarDateToStringShort(value, this.currentLanguage());
  }

  blockReasonKey(line: KlaraPreviewLine): string {
    return klaraBlockReasonKey(line.blockReason);
  }

  blockerReasonKey(blocker: PayrollExportBlocker): string {
    return PAYROLL_BLOCK_REASON_KEYS[blocker.reason];
  }

  outcomeKey(line: KlaraSendLineResult): string {
    return klaraOutcomeKey(line.outcome);
  }

  ledgerStateKey(line: KlaraSendLineResult): string | null {
    return line.ledgerState === null ? null : klaraLedgerStateKey(line.ledgerState);
  }

  unitKey(line: KlaraPreviewLine | KlaraSendLineResult): string {
    return klaraUnitKey(line.unit);
  }

  isSendable(line: KlaraPreviewLine): boolean {
    return line.blockReason === KlaraLineBlockReason.None;
  }

  private send(preview: KlaraPreview): void {
    this.busy.set(true);
    this.klara.send(preview).subscribe({
      next: (outcome) => {
        this.outcome.set(outcome);
        this.preview.set(null);
        this.busy.set(false);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.toast.showError(this.translate.instant(klaraErrorKey(error)));
  }

  private currentLanguage(): string {
    return this.translate.currentLang || this.translate.defaultLang || DomainMessages.DEFAULT_LANG;
  }
}
