// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { htmlToPlainText, sanitizeStoredHtml } from './html-sanitizer.helper';

describe('sanitizeStoredHtml', () => {
  describe('formatting that must survive', () => {
    it('keeps the style attribute used for text alignment', () => {
      const result = sanitizeStoredHtml(
        '<div style="text-align: center">Centered</div>'
      );

      expect(result).toContain('text-align');
      expect(result).toContain('Centered');
    });

    it('keeps the tags produced by the rich text editor toolbar', () => {
      const result = sanitizeStoredHtml(
        '<p><b>bold</b><i>italic</i><u>underline</u></p><ul><li>item</li></ul>'
      );

      expect(result).toContain('<b>bold</b>');
      expect(result).toContain('<i>italic</i>');
      expect(result).toContain('<u>underline</u>');
      expect(result).toContain('<li>item</li>');
    });

    it('keeps tables and images from pasted or received content', () => {
      const result = sanitizeStoredHtml(
        '<table><tr><td>cell</td></tr></table><img src="https://example.com/a.png">'
      );

      expect(result).toContain('<td>cell</td>');
      expect(result).toContain('<img');
    });

    it('keeps links', () => {
      const result = sanitizeStoredHtml('<a href="https://example.com">link</a>');

      expect(result).toContain('href="https://example.com"');
    });
  });

  describe('content that must be removed', () => {
    it('removes event handler attributes on allowed tags', () => {
      const result = sanitizeStoredHtml('<b onmouseover="alert(1)">text</b>');

      expect(result).not.toContain('onmouseover');
      expect(result).toContain('text');
    });

    it('removes style blocks, which would apply to the whole page', () => {
      const result = sanitizeStoredHtml(
        '<style>body{display:none}</style><p>text</p>'
      );

      expect(result).not.toContain('display:none');
      expect(result).not.toContain('<style');
      expect(result).toContain('<p>text</p>');
    });

    it('removes form controls used for phishing', () => {
      const result = sanitizeStoredHtml(
        '<form action="https://evil.example"><input name="password"><button>Send</button></form>'
      );

      expect(result).not.toContain('<form');
      expect(result).not.toContain('<input');
      expect(result).not.toContain('<button');
    });

    it('removes scripts and iframes', () => {
      const result = sanitizeStoredHtml(
        '<script>alert(1)</script><iframe src="https://evil.example"></iframe><p>text</p>'
      );

      expect(result).not.toContain('<script');
      expect(result).not.toContain('<iframe');
      expect(result).toContain('<p>text</p>');
    });

    it('removes javascript: URLs', () => {
      const result = sanitizeStoredHtml('<a href="javascript:alert(1)">link</a>');

      expect(result).not.toContain('javascript:');
    });

    it('removes data attributes', () => {
      const result = sanitizeStoredHtml('<p data-tracking="1">text</p>');

      expect(result).not.toContain('data-tracking');
    });
  });

  describe('content that could cover the application', () => {
    const OVERLAY_LINK = 'https://evil.example/login';

    it('neutralises a fixed full page overlay and keeps its link and text', () => {
      const result = sanitizeStoredHtml(
        `<a href="${OVERLAY_LINK}" style="position:fixed; inset:0; z-index:9999; background:#fff">Session expired</a>`
      );

      expect(result).not.toMatch(/position\s*:/i);
      expect(result).not.toContain('z-index');
      expect(result).toContain(`href="${OVERLAY_LINK}"`);
      expect(result).toContain('Session expired');
    });

    it.each(['POSITION: FIXED !IMPORTANT', 'position:/**/fixed', 'position: sticky', '--p: fixed; position: var(--p)'])(
      'neutralises the variant "%s"',
      (declaration) => {
        const result = sanitizeStoredHtml(`<div style="${declaration}; top: 0">mask</div>`);

        expect(result).not.toMatch(/(^|[";\s])position\s*:/i);
        expect(result).toContain('mask');
      }
    );

    it('neutralises an overlay on a nested element and inside a table', () => {
      const result = sanitizeStoredHtml(
        '<table><tr><td><div><span style="position:fixed;left:0;top:0">mask</span></div></td></tr></table>'
      );

      expect(result).not.toMatch(/position\s*:/i);
      expect(result).toContain('<td>');
    });

    it('removes class attributes, which would reach the host application styles', () => {
      const result = sanitizeStoredHtml('<div class="position-fixed top-0 start-0 w-100 h-100 modal-backdrop">mask</div>');

      expect(result).not.toContain('class=');
      expect(result).toContain('mask');
    });

    it('removes for, so a label cannot activate a host control with a static id', () => {
      const result = sanitizeStoredHtml('<label for="klacksy-autonomy-switch">Click here</label>');

      expect(result).toBe('<label>Click here</label>');
    });

    it('removes id, so stored content cannot take the place of a host element', () => {
      const result = sanitizeStoredHtml('<div id="note-editable-1">note</div>');

      expect(result).toBe('<div>note</div>');
    });

    it('removes name', () => {
      const result = sanitizeStoredHtml('<a name="x">anchor</a><img name="y" src="https://example.com/a.png">');

      expect(result).not.toContain('name=');
      expect(result).toContain('anchor');
    });

    it('removes the attributes and elements that open the top layer', () => {
      const result = sanitizeStoredHtml(
        '<div popover id="p">pop</div><a href="#" popovertarget="p" commandfor="p" command="show-popover">open</a><dialog open>dialog text</dialog>'
      );

      expect(result).not.toContain('popover');
      expect(result).not.toContain('command');
      expect(result).not.toContain('<dialog');
      expect(result).toContain('dialog text');
    });
  });

  describe('ordinary mail layout', () => {
    const FORMATTED_MAIL =
      '<table width="600" cellpadding="0" cellspacing="0" border="0" align="center" bgcolor="#f4f4f4" style="border-collapse:collapse;width:600px">' +
      '<tbody><tr><td style="padding:20px 30px;background-color:#ffffff;font-family:Arial,sans-serif;font-size:14px;color:#333333" valign="top">' +
      '<h1 style="margin:0 0 12px;font-size:22px;color:#0a5c36">Shift plan</h1>' +
      '<p style="margin:0;line-height:1.5">Hello <b>Anna</b>, <span style="color:#c00;text-decoration:underline">please confirm</span>.</p>' +
      '<div style="position:relative;top:2px;text-align:center"><a href="https://example.com/confirm?id=1&amp;t=2" style="display:inline-block;padding:10px 18px;background:#0a5c36;color:#fff;border-radius:4px" target="_blank" rel="noopener noreferrer">Confirm</a></div>' +
      '<p>Plain text with an <i>inline</i> image <img src="https://example.com/logo.png" width="120" height="40" alt="Logo"></p>' +
      '</td></tr></tbody></table>';

    it('passes a formatted mail through byte-identical', () => {
      expect(sanitizeStoredHtml(FORMATTED_MAIL)).toBe(FORMATTED_MAIL);
    });

    it('is idempotent, so the rich text editor does not rewrite its content on every keystroke', () => {
      const inputs = [
        FORMATTED_MAIL,
        '<div style="text-align: center;">Centered</div>',
        '<div class="note" style="position:fixed;color:red">x</div>',
        '<p style="position: f\\69xed; color: red">x</p>',
        '<label for="klacksy-autonomy-switch">x</label><div id="note-editable-1">y</div><a name="x">z</a>',
        '<a href="https://example.com">plain</a>',
        '<a rel="opener" href="https://example.com" target="_top" style="color:red">hostile</a>',
        '<a target="_self" href="/workplace/settings">relative</a><a href="mailto:a@example.com">mail</a>',
        '<svg><a xlink:href="https://example.com"><text>svg</text></a></svg>',
      ];

      for (const html of inputs) {
        const once = sanitizeStoredHtml(html);

        expect(sanitizeStoredHtml(once)).toBe(once);
      }
    });
  });

  describe('links', () => {
    const NEW_TAB = 'target="_blank" rel="noopener noreferrer"';

    it('opens a link in a new tab without a handle on the application', () => {
      expect(sanitizeStoredHtml('<a href="https://example.com/a?b=1">link</a>')).toBe(
        `<a href="https://example.com/a?b=1" ${NEW_TAB}>link</a>`
      );
    });

    it('replaces a hostile rel and target instead of keeping them', () => {
      const result = sanitizeStoredHtml('<a rel="opener" href="https://evil.example" target="_top">link</a>');

      expect(result).toBe('<a rel="noopener noreferrer" href="https://evil.example" target="_blank">link</a>');
    });

    it.each([
      ['a mailto link', 'mailto:planning@example.com'],
      ['a same-origin relative link', '/workplace/settings'],
      ['a fragment link', '#top'],
    ])('opens %s in a new tab as well', (_label, href) => {
      expect(sanitizeStoredHtml(`<a href="${href}">link</a>`)).toBe(`<a href="${href}" ${NEW_TAB}>link</a>`);
    });

    it('covers the links of an image map and of inline SVG', () => {
      const result = sanitizeStoredHtml(
        '<map><area href="https://example.com/area" shape="rect" coords="0,0,10,10"></map>' +
          '<svg><a href="https://example.com/svg"><text>a</text></a><a xlink:href="https://example.com/xlink"><text>b</text></a></svg>'
      );
      const parsed = new DOMParser().parseFromString(result, 'text/html');
      const links = Array.from(parsed.querySelectorAll('area, a'));

      expect(links).toHaveLength(3);
      for (const link of links) {
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toBe('noopener noreferrer');
      }
    });

    it('leaves an anchor without a link alone', () => {
      expect(sanitizeStoredHtml('<a>text</a>')).toBe('<a>text</a>');
    });
  });

  describe('edge cases', () => {
    it('returns an empty string for empty input', () => {
      expect(sanitizeStoredHtml('')).toBe('');
    });

    it('leaves plain text untouched', () => {
      expect(sanitizeStoredHtml('just text')).toBe('just text');
    });
  });
});

describe('htmlToPlainText', () => {
  it('turns block elements into separate lines', () => {
    expect(htmlToPlainText('<p>First</p><p>Second</p>')).toBe('First\nSecond');
  });

  it('turns line breaks into newlines', () => {
    expect(htmlToPlainText('a<br>b')).toBe('a\nb');
  });

  it('strips markup and keeps the text content', () => {
    expect(htmlToPlainText('<p><strong>Bold</strong> and <em>italic</em></p>')).toBe('Bold and italic');
  });

  it('drops empty lines produced by nested block elements', () => {
    expect(htmlToPlainText('<div><p>Only</p></div>')).toBe('Only');
  });

  it('leaves plain text untouched', () => {
    expect(htmlToPlainText('just text')).toBe('just text');
  });

  it('returns an empty string for empty input', () => {
    expect(htmlToPlainText('')).toBe('');
  });
});
