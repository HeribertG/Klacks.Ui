// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { KlaraOpenEntriesSectionComponent } from './klara-open-entries-section.component';
import { KlaraConnectorService } from 'src/app/domain/services/period-closing/klara-connector.service';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { ModalService } from 'src/app/presentation/modal/modal.service';
import { klaraLedgerEntry } from 'src/app/shared/testing/klara-connector.testing';

describe('KlaraOpenEntriesSectionComponent', () => {
  let fixture: ComponentFixture<KlaraOpenEntriesSectionComponent>;
  let component: KlaraOpenEntriesSectionComponent;
  let klara: { listOpenLedgerEntries: ReturnType<typeof vi.fn>; resolveLedgerEntry: ReturnType<typeof vi.fn> };
  let toast: { showError: ReturnType<typeof vi.fn>; showSuccess: ReturnType<typeof vi.fn> };
  let modal: { openModal: ReturnType<typeof vi.fn> };
  const entry = klaraLedgerEntry();

  beforeEach(() => {
    klara = { listOpenLedgerEntries: vi.fn().mockReturnValue(of([entry])), resolveLedgerEntry: vi.fn() };
    toast = { showError: vi.fn(), showSuccess: vi.fn() };
    modal = { openModal: vi.fn() };
    TestBed.configureTestingModule({
      imports: [KlaraOpenEntriesSectionComponent, TranslateModule.forRoot()],
      providers: [
        { provide: KlaraConnectorService, useValue: klara },
        { provide: ToastShowService, useValue: toast },
        { provide: ModalService, useValue: modal },
      ],
    });
    fixture = TestBed.createComponent(KlaraOpenEntriesSectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lists the open sends with the person and the hint to check KLARA first', () => {
    expect(fixture.nativeElement.textContent).toContain('Doe, Jane');
    expect(fixture.nativeElement.textContent).toContain('klara.open.description');
  });

  it('needs a note before an entry can be cleared', () => {
    expect(component.canResolve(entry)).toBe(false);

    component.setNote(entry, '   ');
    expect(component.canResolve(entry)).toBe(false);

    component.setNote(entry, 'payslip checked');
    expect(component.canResolve(entry)).toBe(true);
  });

  it('cannot clear a row that is still being sent', () => {
    const pending = klaraLedgerEntry({ id: 'ledger-2', isResolvable: false });
    component.setNote(pending, 'checked');

    expect(component.canResolve(pending)).toBe(false);
  });

  it('records "found" and reloads the list', () => {
    klara.resolveLedgerEntry.mockReturnValue(of(entry));
    component.setNote(entry, 'payslip checked');

    component.markFound(entry);

    expect(klara.resolveLedgerEntry).toHaveBeenCalledWith(entry.id, true, 'payslip checked');
    expect(klara.listOpenLedgerEntries).toHaveBeenCalledTimes(2);
    expect(component.noteOf(entry)).toBe('');
  });

  it('asks before recording "not in KLARA"', () => {
    klara.resolveLedgerEntry.mockReturnValue(of(entry));
    component.setNote(entry, 'missing on payslip');

    component.requestNotFound(entry);
    expect(klara.resolveLedgerEntry).not.toHaveBeenCalled();

    (modal.openModal.mock.calls[0][0] as { onConfirm: () => void }).onConfirm();
    expect(klara.resolveLedgerEntry).toHaveBeenCalledWith(entry.id, false, 'missing on payslip');
  });
});
