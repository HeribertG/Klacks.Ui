// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Makes every link in untrusted HTML leave the application in a new tab without a handle on it.
 * A link that navigates the Klacks tab itself takes the user to a sender-controlled page that can
 * imitate the login, and a sender-supplied rel="opener" would give that page window.opener.
 */

const LINK_ATTRIBUTES: readonly string[] = ['href', 'xlink:href'];
const TARGET_ATTRIBUTE = 'target';
const REL_ATTRIBUTE = 'rel';
const NEW_TAB_TARGET = '_blank';
const ISOLATED_REL = 'noopener noreferrer';

/**
 * Sets target="_blank" and overwrites rel with "noopener noreferrer" on an element that carries a link.
 * Existing attributes are overwritten in place and missing ones are appended in a fixed order, so a
 * second pass over the output changes nothing.
 *
 * @param element - Element of the sanitiser's working document, after its attributes were sanitised
 */
export function openLinkInNewTab(element: Element): void {
  if (!LINK_ATTRIBUTES.some(attribute => element.hasAttribute(attribute))) {
    return;
  }

  element.setAttribute(TARGET_ATTRIBUTE, NEW_TAB_TARGET);
  element.setAttribute(REL_ATTRIBUTE, ISOLATED_REL);
}
