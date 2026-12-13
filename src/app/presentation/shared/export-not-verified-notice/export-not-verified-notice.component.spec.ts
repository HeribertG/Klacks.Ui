// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { EXPORT_NOT_LIVE_VERIFIED_KEYS } from 'src/app/domain/constants/export-not-live-verified.constants';
import { ExportNotVerifiedNoticeComponent } from './export-not-verified-notice.component';

const NOTICE_SELECTOR = '.export-not-verified-notice';

describe('ExportNotVerifiedNoticeComponent', () => {
  let fixture: ComponentFixture<ExportNotVerifiedNoticeComponent>;

  const setup = async (liveVerified: boolean): Promise<void> => {
    await TestBed.configureTestingModule({
      imports: [ExportNotVerifiedNoticeComponent, TranslateModule.forRoot()],
    }).compileComponents();

    fixture = TestBed.createComponent(ExportNotVerifiedNoticeComponent);
    fixture.componentRef.setInput('liveVerified', liveVerified);
    fixture.detectChanges();
  };

  const notice = (): HTMLElement | null => fixture.nativeElement.querySelector(NOTICE_SELECTOR);

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('shows the warning as a status, not an alert, for a format that is not live verified', async () => {
    await setup(false);

    expect(notice()?.textContent?.trim()).toBe(EXPORT_NOT_LIVE_VERIFIED_KEYS.warning);
    expect(notice()?.getAttribute('role')).toBe('status');
  });

  it('renders nothing for a live-verified format', async () => {
    await setup(true);

    expect(notice()).toBeNull();
  });
});
