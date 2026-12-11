// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { confineInlineStyle } from './inline-style-confinement.helper';

describe('confineInlineStyle', () => {
  const confine = (styleText: string): string | null => {
    const element = document.createElement('div');
    element.setAttribute('style', styleText);

    confineInlineStyle(element);

    return element.getAttribute('style');
  };

  describe('positions that leave the container', () => {
    it.each([
      ['fixed', 'position: fixed'],
      ['sticky', 'position: sticky'],
      ['the vendor sticky', 'position: -webkit-sticky'],
      ['upper case', 'POSITION: FIXED'],
      ['!important', 'position: fixed !important'],
      ['!important without a space, upper case', 'position:fixed!IMPORTANT'],
      ['a comment inside the value', 'position:/**/fixed'],
      ['a custom property reference', '--p: fixed; position: var(--p)'],
    ])('removes %s', (_label, styleText) => {
      const result = confine(`color: red; ${styleText}; inset: 0`) ?? '';

      expect(result.toLowerCase()).not.toMatch(/(^|[;\s])position\s*:/);
      expect(result).toContain('color: red');
    });

    it('never passes a CSS escape through verbatim (pins only that: jsdom drops the escaped declaration, a browser decodes it)', () => {
      const result = confine('color: red; position: f\\69xed; p\\6fsition: fixed') ?? '';

      expect(result).not.toContain('\\');
      expect(result.toLowerCase()).not.toContain('fixed');
    });

    it('drops the attribute when nothing else is left', () => {
      expect(confine('position: fixed')).toBeNull();
    });
  });

  describe('z-index', () => {
    it.each(['9999', '2147483647 !important', '-9999', 'calc(9999)', 'var(--z)'])('removes z-index: %s', (value) => {
      const result = confine(`color: red; z-index: ${value}`) ?? '';

      expect(result).not.toContain('z-index');
      expect(result).toContain('color: red');
    });

    it.each(['1', '100', '-1', 'auto'])('keeps z-index: %s', (value) => {
      expect(confine(`z-index: ${value}`)).toBe(`z-index: ${value}`);
    });
  });

  describe('test DOM parser', () => {
    it.each(['position: fixed', 'position:/**/fixed', 'z-index: calc(9999)', 'z-index: var(--z)'])(
      'has "%s" parsed by the test DOM, so its removal is the decision of the helper',
      (declaration) => {
        const element = document.createElement('div');
        element.setAttribute('style', declaration);
        const property = declaration.split(':')[0].toLowerCase();

        expect(element.style.getPropertyValue(property)).not.toBe('');
      }
    );
  });

  describe('styles that must survive untouched', () => {
    it.each([
      'text-align:center',
      'position:relative;top:2px',
      'position: absolute; left: 0',
      'background-position: center; color:#333',
      'margin:0cm;mso-line-height-rule:exactly;font-family:"Segoe UI",sans-serif',
      'WIDTH:100%;border-collapse:collapse',
    ])('leaves "%s" byte-identical', (styleText) => {
      expect(confine(styleText)).toBe(styleText);
    });

    it('ignores an element without a style attribute', () => {
      const element = document.createElement('div');

      confineInlineStyle(element);

      expect(element.hasAttribute('style')).toBe(false);
    });
  });

  it('removes the style attribute of an element without a style object', () => {
    const element = document.createElementNS('urn:unknown', 'thing');
    element.setAttribute('style', 'position: fixed');

    confineInlineStyle(element);

    expect(element.hasAttribute('style')).toBe(false);
  });
});
