// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Central DOMPurify configuration for every path that renders stored HTML
 * (rich text editor content, received e-mail bodies).
 *
 * DOMPurify's default allowlist already strips scripts, event handlers and
 * javascript: URLs, but it keeps <style> blocks and form controls. A <style>
 * block injected through an e-mail or a pasted Word document applies to the
 * whole page, which allows UI redressing; form controls allow credential
 * phishing inside an otherwise trusted view. Both categories are removed here.
 *
 * The style ATTRIBUTE stays allowed on purpose: the rich text editor produces
 * inline styles for text alignment, and stripping them would both lose existing
 * formatting and make InitContentDirective rewrite innerHTML on every keystroke.
 * Only the declarations that leave the container are removed (confineInlineStyle).
 *
 * The class attribute is removed: with the sender's style blocks gone, a class can
 * only match the host application's CSS (for example Bootstrap's position-fixed),
 * which rebuilds a full page overlay without any inline style. The attributes that
 * open a popover or a modal dialog are removed because the top layer ignores every
 * containment of the rendering container.
 *
 * id, name and for are removed: a label pointing at a host control activates it from
 * inside the content whatever the container confines, and a stored id can take the
 * place of a host element in document.getElementById. SANITIZE_NAMED_PROPS is not an
 * option, it prefixes again on every pass and InitContentDirective needs a stable result.
 *
 * Every link opens in a new tab with rel="noopener noreferrer" (openLinkInNewTab);
 * target is allowed only so that this value keeps its place on a second pass.
 *
 * A private DOMPurify instance carries the hooks, so jsPDF, which shares the default
 * instance, is not affected.
 */

import DOMPurify from 'dompurify';
import { confineInlineStyle } from './inline-style-confinement.helper';
import { openLinkInNewTab } from './link-new-tab.helper';

const FORBIDDEN_TAGS = [
  'style',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'iframe',
  'object',
  'embed',
  'base',
  'link',
  'meta',
  'dialog',
];

const FORBIDDEN_ATTRIBUTES = [
  'class',
  'id',
  'name',
  'for',
  'popover',
  'popovertarget',
  'popovertargetaction',
  'command',
  'commandfor',
  'interestfor',
];

const ADDED_ATTRIBUTES = ['target'];

const storedHtmlPurifier = DOMPurify(window);
storedHtmlPurifier.addHook('afterSanitizeAttributes', confineInlineStyle);
storedHtmlPurifier.addHook('afterSanitizeAttributes', openLinkInNewTab);

/**
 * Sanitises HTML that was stored by one user and is rendered for another.
 *
 * @param html - Untrusted HTML from the backend
 * @returns Sanitised HTML safe to assign to innerHTML
 */
export function sanitizeStoredHtml(html: string): string {
  if (!html) {
    return '';
  }

  return storedHtmlPurifier.sanitize(html, {
    FORBID_TAGS: FORBIDDEN_TAGS,
    FORBID_ATTR: FORBIDDEN_ATTRIBUTES,
    ADD_ATTR: ADDED_ATTRIBUTES,
    ALLOW_DATA_ATTR: false,
  });
}

const LINE_BREAKING_TAGS = 'br, p, div, li, tr, h1, h2, h3, h4, h5, h6';

/**
 * Converts stored rich text HTML into plain text for outputs that cannot render markup,
 * such as the PDF report renderer. Block level elements become line breaks so a multi
 * paragraph description keeps its structure instead of collapsing into one line.
 *
 * @param html - Rich text HTML from the backend, may already be plain text
 * @returns Plain text with one line per block element and no empty lines
 */
export function htmlToPlainText(html: string): string {
  if (!html) {
    return '';
  }

  const parsed = new DOMParser().parseFromString(sanitizeStoredHtml(html), 'text/html');
  parsed.body.querySelectorAll(LINE_BREAKING_TAGS).forEach(element => element.insertAdjacentText('afterend', '\n'));

  return (parsed.body.textContent ?? '')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');
}
