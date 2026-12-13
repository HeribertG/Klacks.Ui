// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { HttpErrorResponse } from '@angular/common/http';
import {
  KLARA_ERROR_KEYS,
  isKlaraPlaygroundBlocked,
  klaraConflictingUnitCode,
  klaraDefaultMonth,
  klaraErrorKey,
  klaraMonthRange,
  klaraSendNeedsReadBack,
} from './klara-connector.helper';
import { calendarDateKey } from './calendar-date.helper';
import { KlaraQuantityUnit } from 'src/app/domain/models/period-closing/klara/klara-quantity-unit';
import { KLARA_CONNECTOR_ERROR_CODES } from 'src/app/domain/models/period-closing/klara/klara-connector-error-codes';
import { PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE } from 'src/app/domain/constants/playground.constants';
import { CALENDAR_TEST_ZONES, useTimeZone } from 'src/app/shared/testing/time-zone.testing';

const coded = (status: number, errorCode: string): HttpErrorResponse =>
  new HttpErrorResponse({ status, error: { errorCode } });

describe('klara-connector.helper', () => {
  describe.each(CALENDAR_TEST_ZONES)('in browser zone %s', (zone) => {
    useTimeZone(zone);

    it('turns a month into its first and last calendar day', () => {
      const range = klaraMonthRange('2027-02');

      expect(calendarDateKey(range!.fromDate)).toBe('2027-02-01');
      expect(calendarDateKey(range!.untilDate)).toBe('2027-02-28');
    });

    it('defaults to the month before today, across the year boundary', () => {
      expect(klaraDefaultMonth(new Date(2027, 0, 15))).toBe('2026-12');
      expect(klaraDefaultMonth(new Date(2027, 2, 31))).toBe('2027-02');
    });
  });

  it('refuses a malformed month', () => {
    expect(klaraMonthRange('2027-2')).toBeNull();
    expect(klaraMonthRange('')).toBeNull();
  });

  it('finds a code declared with two units and ignores empty codes', () => {
    const target = (code: string, unit: KlaraQuantityUnit) => ({ code, unit });
    expect(
      klaraConflictingUnitCode({
        baseHours: target('1005', KlaraQuantityUnit.Hours),
        surchargeHours: target(' 1005 ', KlaraQuantityUnit.Days),
        absences: {},
      }),
    ).toBe('1005');
    expect(
      klaraConflictingUnitCode({
        baseHours: target('1005', KlaraQuantityUnit.Hours),
        surchargeHours: target('', KlaraQuantityUnit.Days),
        absences: { a: target('2000', KlaraQuantityUnit.Days) },
      }),
    ).toBeNull();
  });

  it('translates connector codes, the playground block and plain statuses', () => {
    expect(klaraErrorKey(coded(409, KLARA_CONNECTOR_ERROR_CODES.previewExpired))).toBe('klara.error.klaraPreviewExpired');
    expect(klaraErrorKey(coded(403, PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE))).toBe(KLARA_ERROR_KEYS.playground);
    expect(isKlaraPlaygroundBlocked(coded(403, PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE))).toBe(true);
    expect(klaraErrorKey(new HttpErrorResponse({ status: 403 }))).toBe(KLARA_ERROR_KEYS.forbidden);
    expect(klaraErrorKey(new HttpErrorResponse({ status: 500 }))).toBe(KLARA_ERROR_KEYS.unreachable);
    expect(klaraErrorKey(new HttpErrorResponse({ status: 0 }))).toBe(KLARA_ERROR_KEYS.unreachable);
    expect(klaraErrorKey(new Error('x'))).toBe(KLARA_ERROR_KEYS.generic);
  });

  it('reads a send back unless it was refused before anything was posted', () => {
    expect(klaraSendNeedsReadBack(new HttpErrorResponse({ status: 500 }))).toBe(true);
    expect(klaraSendNeedsReadBack(new HttpErrorResponse({ status: 0 }))).toBe(true);
    expect(klaraSendNeedsReadBack(coded(409, KLARA_CONNECTOR_ERROR_CODES.contentChanged))).toBe(true);
    expect(klaraSendNeedsReadBack(coded(409, KLARA_CONNECTOR_ERROR_CODES.previewExpired))).toBe(false);
    expect(klaraSendNeedsReadBack(coded(409, KLARA_CONNECTOR_ERROR_CODES.runNotPreviewed))).toBe(false);
    expect(klaraSendNeedsReadBack(new HttpErrorResponse({ status: 400 }))).toBe(false);
    expect(klaraSendNeedsReadBack(new HttpErrorResponse({ status: 404 }))).toBe(false);
  });
});
