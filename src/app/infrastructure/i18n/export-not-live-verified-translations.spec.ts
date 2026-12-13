// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Guards the "not live verified" export warning texts: every core language carries the warning and the short
 * per-format marker, so a selected export format never shows a raw translation key instead of the warning.
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { EXPORT_NOT_LIVE_VERIFIED_KEYS } from 'src/app/domain/constants/export-not-live-verified.constants';

const CORE_LANGUAGES = ['de', 'en', 'fr', 'it'] as const;
const I18N_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../../../assets/i18n');

const load = (language: string): Record<string, string> =>
  JSON.parse(readFileSync(resolve(I18N_DIR, `${language}.json`), 'utf8'));

describe('export not live verified translations', () => {
  it.each(CORE_LANGUAGES)('translates the warning and the marker in %s', (language) => {
    const translations = load(language);

    Object.values(EXPORT_NOT_LIVE_VERIFIED_KEYS).forEach((key) => {
      expect(translations[key], `${language}: ${key}`).toBeTruthy();
      expect(translations[key], `${language}: ${key}`).not.toBe(key);
    });
  });
});
