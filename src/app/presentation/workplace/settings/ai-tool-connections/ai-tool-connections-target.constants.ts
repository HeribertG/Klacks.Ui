// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Klacksy in-page target ids of the AI tool connections card that open one of its tabs. The targets of the former
 * separate cards (personal-access-tokens, oauth-connections) stay valid and open the tab that now holds their content;
 * the card host target (ai-tool-connections) keeps the tab the user is looking at. The literal ids in the template
 * (data-klacksy-target) stay the source of truth for the manifest scan.
 * @param AiToolConnectionsTab - Tab of the card: connect (address and instructions), tools (token list) or rules (trust rules)
 */

export type AiToolConnectionsTab = 'connect' | 'tools' | 'rules';

export const AI_TOOL_CONNECTIONS_TAB_TARGETS: Readonly<Record<string, AiToolConnectionsTab>> = {
  'personal-access-tokens': 'tools',
  'oauth-connections': 'rules',
};
