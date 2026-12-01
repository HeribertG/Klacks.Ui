// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Guards the translations of the AI tool connections card and its rules tab (OAuth connection settings): every key
 * the two templates use, the Klacksy labels of the card and its tabs, and every validation message of the own-targets
 * list must exist in each core language, and no non-English core language may merely repeat the English text.
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { OAUTH_CUSTOM_TARGET_ERROR } from 'src/app/domain/constants/oauth-connection.constants';

const CORE_LANGUAGES = ['de', 'en', 'fr', 'it'] as const;
const NON_ENGLISH_CORE_LANGUAGES = ['de', 'fr', 'it'] as const;
const SPEC_DIR = dirname(fileURLToPath(import.meta.url));
const I18N_DIR = resolve(SPEC_DIR, '../../../assets/i18n');
const SETTINGS_DIR = resolve(SPEC_DIR, '../../presentation/workplace/settings');
const TEMPLATES = [
  resolve(SETTINGS_DIR, 'oauth-connection-settings/oauth-connection-settings.component.html'),
  resolve(SETTINGS_DIR, 'ai-tool-connections/ai-tool-connections.component.html'),
];
const TEMPLATE_KEY_PATTERN = /["'](setting\.(?:oauthConnection|aiToolConnections)\.[A-Za-z.-]+)["']/g;
const LABEL_KEYS = ['settings.aiToolConnections', 'settings.personalAccessTokens', 'settings.oauthConnections'];
const TARGETS_HEADER_KEY = 'setting.oauthConnection.targets.header';
const REMOVED_KEYS = [
  'setting.oauthConnection.headline',
  'setting.oauthConnection.hint',
  'setting.oauthConnection.mode',
  'setting.oauthConnection.mode.trusted',
  'setting.oauthConnection.mode.off',
  'setting.oauthConnection.mode.hint',
  'setting.oauthConnection.builtin.hint',
  'setting.personal-access-tokens.title',
];

const load = (language: string): Record<string, string> =>
  JSON.parse(readFileSync(resolve(I18N_DIR, `${language}.json`), 'utf8'));

const templateKeys = (): string[] =>
  TEMPLATES.flatMap((template) =>
    [...readFileSync(template, 'utf8').matchAll(TEMPLATE_KEY_PATTERN)].map((match) => match[1]),
  );

const REQUIRED_KEYS: readonly string[] = [
  ...new Set([...LABEL_KEYS, ...templateKeys(), ...Object.values(OAUTH_CUSTOM_TARGET_ERROR)]),
];

describe('OAuth connection translations', () => {
  const byLanguage = new Map(CORE_LANGUAGES.map((language) => [language, load(language)]));

  it('finds the keys the template uses', () => {
    expect(templateKeys().length).toBeGreaterThan(10);
    expect(REQUIRED_KEYS).toContain(OAUTH_CUSTOM_TARGET_ERROR.Duplicate);
  });

  it('finds the keys of both templates', () => {
    expect(templateKeys()).toContain('setting.aiToolConnections.connect.address-label');
    expect(templateKeys()).toContain('setting.oauthConnection.enabled');
  });

  it.each(CORE_LANGUAGES)('translates every key of the card in %s', (language) => {
    const translations = byLanguage.get(language)!;

    REQUIRED_KEYS.forEach((key) => {
      expect(translations[key], `${language}: ${key}`).toBeTruthy();
      expect(translations[key], `${language}: ${key}`).not.toBe(key);
    });
  });

  it.each(NON_ENGLISH_CORE_LANGUAGES)('does not fall back to the English text in %s', (language) => {
    const translations = byLanguage.get(language)!;
    const english = byLanguage.get('en')!;

    REQUIRED_KEYS.forEach((key) => {
      expect(translations[key], `${language}: ${key}`).not.toBe(english[key]);
    });
  });

  it.each(CORE_LANGUAGES)('no longer carries the texts of the former cards in %s', (language) => {
    const translations = byLanguage.get(language)!;

    REMOVED_KEYS.forEach((key) => {
      expect(translations[key], `${language}: ${key}`).toBeUndefined();
    });
  });

  it.each(CORE_LANGUAGES)('keeps the own-targets counter placeholders in the header in %s', (language) => {
    const header = byLanguage.get(language)![TARGETS_HEADER_KEY];

    expect(header).toContain('{{count}}');
    expect(header).toContain('{{max}}');
  });
});
