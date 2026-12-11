// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Strips the inline style declarations that let untrusted HTML paint outside its container:
 * every position outside the allow list (fixed, sticky, vendor variants, var() references)
 * and every z-index that is not a small integer.
 *
 * This is the second layer only. Offsets, negative margins, transforms and host CSS can still
 * move content, so the rendering container must confine its descendants as well (contain: paint).
 *
 * Test note: the specs run on jsdom, whose CSS parser is not the browser's. A removal spec fails
 * when the helper does nothing, because an untouched attribute keeps its text. Only the escape
 * spec leans on jsdom dropping the declaration; it pins "never passed through verbatim" and no more.
 */

const STYLE_ATTRIBUTE = 'style';
const POSITION_PROPERTY = 'position';
const Z_INDEX_PROPERTY = 'z-index';
const Z_INDEX_AUTO = 'auto';
const ALLOWED_POSITION_VALUES: ReadonlySet<string> = new Set(['static', 'relative', 'absolute']);
const MAX_INLINE_Z_INDEX = 100;
const INTEGER_PATTERN = /^-?\d+$/;
const CSS_ESCAPE_CHARACTER = '\\';

/**
 * Removes a forbidden position and an unbounded z-index from the element's style attribute.
 *
 * The values are read from the parsed style object, so upper case, comments, escapes and
 * !important are resolved by the CSS parser that also renders the result. The attribute text
 * stays byte-identical when nothing is removed, because InitContentDirective rewrites innerHTML
 * (and resets the caret) on any difference; only text with a CSS escape is re-serialised.
 *
 * @param element - Element of the sanitiser's working document whose style attribute is checked
 */
export function confineInlineStyle(element: Element): void {
  const rawStyle = element.getAttribute(STYLE_ATTRIBUTE);
  if (rawStyle === null) {
    return;
  }

  const style = readInlineStyle(element);
  if (!style) {
    element.removeAttribute(STYLE_ATTRIBUTE);
    return;
  }

  const hasEscape = rawStyle.includes(CSS_ESCAPE_CHARACTER);
  const removedPosition = removeUnless(style, POSITION_PROPERTY, isAllowedPosition);
  const removedZIndex = removeUnless(style, Z_INDEX_PROPERTY, isBoundedZIndex);

  if (!removedPosition && !removedZIndex && !hasEscape) {
    return;
  }

  if (style.length === 0) {
    element.removeAttribute(STYLE_ATTRIBUTE);
  } else {
    element.setAttribute(STYLE_ATTRIBUTE, style.cssText);
  }
}

function readInlineStyle(element: Element): CSSStyleDeclaration | undefined {
  const style: unknown = STYLE_ATTRIBUTE in element ? element[STYLE_ATTRIBUTE] : undefined;

  return style instanceof CSSStyleDeclaration ? style : undefined;
}

function removeUnless(style: CSSStyleDeclaration, property: string, isAllowed: (value: string) => boolean): boolean {
  const value = style.getPropertyValue(property).trim().toLowerCase();
  if (!value || isAllowed(value)) {
    return false;
  }

  style.removeProperty(property);
  return true;
}

function isAllowedPosition(value: string): boolean {
  return ALLOWED_POSITION_VALUES.has(value);
}

function isBoundedZIndex(value: string): boolean {
  if (value === Z_INDEX_AUTO) {
    return true;
  }

  return INTEGER_PATTERN.test(value) && Math.abs(Number(value)) <= MAX_INLINE_Z_INDEX;
}
