// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { ExportFormatOption } from 'src/app/domain/models/period-closing/export-format-option';
import { isSelectedFormatLiveVerified } from './export-format-verification.helper';

const OPTIONS: ExportFormatOption[] = [
  { key: 'xml', labelKey: 'periodClosing.format.xml', liveVerified: false },
  { key: 'datev', labelKey: 'periodClosing.format.datev', liveVerified: true },
];

describe('isSelectedFormatLiveVerified', () => {
  it('is true only for a selected format the backend marked as verified', () => {
    expect(isSelectedFormatLiveVerified(OPTIONS, 'datev')).toBe(true);
  });

  it('is false for an unverified format', () => {
    expect(isSelectedFormatLiveVerified(OPTIONS, 'xml')).toBe(false);
  });

  it('is false for a key missing from the options', () => {
    expect(isSelectedFormatLiveVerified(OPTIONS, 'banana-ch')).toBe(false);
  });
});
