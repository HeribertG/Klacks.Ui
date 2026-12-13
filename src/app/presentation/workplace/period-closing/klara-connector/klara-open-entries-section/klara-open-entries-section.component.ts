// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Open KLARA sends: ledger rows whose outcome is unknown (Uncertain, and Pending rows of an interrupted send). They
 * block a new send of the same person, month and code. The administrator first checks the person's payslip in KLARA
 * (the remark names the run), then records the finding with a mandatory note: "found" keeps the line blocked, "not
 * found" frees it for a new send and therefore asks for a confirmation.
 * @param notes - Note typed per ledger row id
 */

import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { ModalService } from 'src/app/presentation/modal/modal.service';
import { ModalType } from 'src/app/presentation/modal/modal-type.enum';
import { KlaraConnectorService } from 'src/app/domain/services/period-closing/klara-connector.service';
import { KlaraLedgerEntry } from 'src/app/domain/models/period-closing/klara/klara-ledger-entry';
import { KLARA_RESOLVE_NOTE_MAX_LENGTH } from 'src/app/domain/constants/klara-connector.constants';
import { DomainMessages } from 'src/app/domain/constants/messages';
import { CalendarDateToStringShort } from 'src/app/domain/helpers/date.helper';
import { klaraErrorKey } from 'src/app/domain/helpers/klara-connector.helper';
import { klaraLedgerStateKey, klaraUnitKey } from '../klara-connector-labels';

@Component({
  selector: 'app-klara-open-entries-section',
  templateUrl: './klara-open-entries-section.component.html',
  styleUrls: ['./klara-open-entries-section.component.scss'],
  standalone: true,
  imports: [FormsModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KlaraOpenEntriesSectionComponent implements OnInit {
  private klara = inject(KlaraConnectorService);
  private toast = inject(ToastShowService);
  private translate = inject(TranslateService);
  private modal = inject(ModalService);

  public readonly noteMaxLength = KLARA_RESOLVE_NOTE_MAX_LENGTH;
  public entries = signal<KlaraLedgerEntry[]>([]);
  public loaded = signal<boolean>(false);
  public busy = signal<boolean>(false);
  public notes = signal<Readonly<Record<string, string>>>({});

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.busy.set(true);
    this.klara.listOpenLedgerEntries().subscribe({
      next: (entries) => {
        this.entries.set(entries);
        this.loaded.set(true);
        this.busy.set(false);
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  noteOf(entry: KlaraLedgerEntry): string {
    return this.notes()[entry.id] ?? '';
  }

  setNote(entry: KlaraLedgerEntry, note: string): void {
    this.notes.update((notes) => ({ ...notes, [entry.id]: note }));
  }

  canResolve(entry: KlaraLedgerEntry): boolean {
    return !this.busy() && entry.isResolvable && this.noteOf(entry).trim().length > 0;
  }

  markFound(entry: KlaraLedgerEntry): void {
    this.resolve(entry, true);
  }

  requestNotFound(entry: KlaraLedgerEntry): void {
    this.modal.openModal({
      type: ModalType.Confirmation,
      title: this.translate.instant('klara.open.confirmNotFoundTitle'),
      message: this.translate.instant('klara.open.confirmNotFoundBody', { person: entry.clientName, code: entry.klaraCode }),
      confirmText: this.translate.instant('klara.open.notFound'),
      cancelText: this.translate.instant('klara.action.cancel'),
      onConfirm: () => this.resolve(entry, false),
    });
  }

  stateKey(entry: KlaraLedgerEntry): string {
    return klaraLedgerStateKey(entry.state);
  }

  unitKey(entry: KlaraLedgerEntry): string {
    return klaraUnitKey(entry.unit);
  }

  formatDate(value: string): string {
    return CalendarDateToStringShort(value, this.translate.currentLang || this.translate.defaultLang || DomainMessages.DEFAULT_LANG);
  }

  private resolve(entry: KlaraLedgerEntry, foundInKlara: boolean): void {
    const note = this.noteOf(entry);
    if (note.trim().length === 0) {
      this.toast.showError(this.translate.instant('klara.open.noteRequired'));
      return;
    }
    this.busy.set(true);
    this.klara.resolveLedgerEntry(entry.id, foundInKlara, note).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.showSuccess(this.translate.instant('klara.open.resolved'), '');
        this.notes.update((notes) => Object.fromEntries(Object.entries(notes).filter(([id]) => id !== entry.id)));
        this.reload();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.toast.showError(this.translate.instant(klaraErrorKey(error)));
  }
}
