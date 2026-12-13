// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Pure rules of the KLARA connector views: the whole-month range of a "yyyy-MM" choice as calendar-date wire values,
 * the default month (the month before the company's today), the KLARA code declared with two units (refused by the
 * server, checked before saving), the translation key of a failed connector request, and whether a failed send must be
 * read back from the server because lines may have been posted.
 * @param month - Month choice "yyyy-MM" as an input of type month delivers it
 * @param today - The company's today (companyToday())
 * @param mapping - The KLARA mapping being edited
 * @param error - The failed response of a connector request
 */

import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { toCalendarDateWire } from './calendar-date.helper';
import { readErrorCode } from './read-refusal-code.helper';
import { KLARA_CONNECTOR_ERROR_CODES } from 'src/app/domain/models/period-closing/klara/klara-connector-error-codes';
import { KlaraWageTypeMapping } from 'src/app/domain/models/period-closing/klara/klara-wage-type-mapping';
import { KlaraWageTypeTarget } from 'src/app/domain/models/period-closing/klara/klara-wage-type-target';
import { KlaraPreviewRequest } from 'src/app/domain/models/period-closing/klara/klara-preview-request';
import { PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE } from 'src/app/domain/constants/playground.constants';

const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;
const MONTH_PART_WIDTH = 2;
const MONTH_PART_PAD = '0';
const FIRST_DAY = 1;
const DAY_BEFORE_FIRST = 0;
const NEXT_MONTH = 1;
const PREVIOUS_MONTH = -1;
const NO_RESPONSE_STATUS = 0;
const SERVER_ERROR_MIN_STATUS = 500;

const KLARA_ERROR_KEY_PREFIX = 'klara.error.';

export const KLARA_ERROR_KEYS = {
  generic: `${KLARA_ERROR_KEY_PREFIX}generic`,
  invalidRequest: `${KLARA_ERROR_KEY_PREFIX}invalidRequest`,
  notFound: `${KLARA_ERROR_KEY_PREFIX}notFound`,
  forbidden: `${KLARA_ERROR_KEY_PREFIX}forbidden`,
  unreachable: `${KLARA_ERROR_KEY_PREFIX}unreachable`,
  playground: `${KLARA_ERROR_KEY_PREFIX}playground`,
} as const;

const CODE_KEYS: ReadonlyMap<string, string> = new Map(
  Object.values(KLARA_CONNECTOR_ERROR_CODES).map((code) => [code, `${KLARA_ERROR_KEY_PREFIX}${code}`]),
);

const SEND_REFUSED_BEFORE_POSTING: ReadonlySet<string> = new Set([
  KLARA_CONNECTOR_ERROR_CODES.notConfigured,
  KLARA_CONNECTOR_ERROR_CODES.previewExpired,
  KLARA_CONNECTOR_ERROR_CODES.planMismatch,
  KLARA_CONNECTOR_ERROR_CODES.runNotPreviewed,
]);

export function klaraMonthRange(month: string): KlaraPreviewRequest | null {
  const match = month.match(MONTH_PATTERN);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const first = new Date(year, monthIndex, FIRST_DAY);
  const last = new Date(year, monthIndex + NEXT_MONTH, DAY_BEFORE_FIRST);
  return { fromDate: toCalendarDateWire(first), untilDate: toCalendarDateWire(last) };
}

export function klaraDefaultMonth(today: Date): string {
  const previous = new Date(today.getFullYear(), today.getMonth() + PREVIOUS_MONTH, FIRST_DAY);
  const month = String(previous.getMonth() + 1).padStart(MONTH_PART_WIDTH, MONTH_PART_PAD);
  return `${previous.getFullYear()}-${month}`;
}

export function klaraConflictingUnitCode(mapping: KlaraWageTypeMapping): string | null {
  const targets = [mapping.baseHours, mapping.surchargeHours, ...Object.values(mapping.absences)]
    .filter((t): t is KlaraWageTypeTarget => t !== null && t.code.trim().length > 0);
  const unitByCode = new Map<string, number>();
  for (const target of targets) {
    const code = target.code.trim();
    const known = unitByCode.get(code);
    if (known !== undefined && known !== target.unit) {
      return code;
    }
    unitByCode.set(code, target.unit);
  }
  return null;
}

export function isKlaraPlaygroundBlocked(error: unknown): boolean {
  return readErrorCode(error) === PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE;
}

export function klaraErrorKey(error: unknown): string {
  const code = readErrorCode(error);
  if (code === PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE) {
    return KLARA_ERROR_KEYS.playground;
  }
  const coded = code ? CODE_KEYS.get(code) : undefined;
  if (coded) {
    return coded;
  }
  if (!(error instanceof HttpErrorResponse)) {
    return KLARA_ERROR_KEYS.generic;
  }
  switch (error.status) {
    case HttpStatusCode.BadRequest:
      return KLARA_ERROR_KEYS.invalidRequest;
    case HttpStatusCode.NotFound:
      return KLARA_ERROR_KEYS.notFound;
    case HttpStatusCode.Forbidden:
      return KLARA_ERROR_KEYS.forbidden;
    default:
      return error.status === NO_RESPONSE_STATUS || error.status >= SERVER_ERROR_MIN_STATUS
        ? KLARA_ERROR_KEYS.unreachable
        : KLARA_ERROR_KEYS.generic;
  }
}

/**
 * False only for a send refused before the run was claimed (bad request, connector not configured, outdated or
 * mismatching dry run, run already confirmed, run not found); every other failure may have posted lines.
 */
export function klaraSendNeedsReadBack(error: unknown): boolean {
  if (
    error instanceof HttpErrorResponse &&
    (error.status === HttpStatusCode.BadRequest || error.status === HttpStatusCode.NotFound)
  ) {
    return false;
  }
  const code = readErrorCode(error);
  return code === null || !SEND_REFUSED_BEFORE_POSTING.has(code);
}
