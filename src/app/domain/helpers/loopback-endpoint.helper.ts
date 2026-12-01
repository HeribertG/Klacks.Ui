// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Tells whether an endpoint address points at the computer running Klacks itself (localhost, 127.0.0.1 or [::1]),
 * so tools on the internet cannot reach it. An empty or unparsable address is not a loopback address.
 * @param url - The endpoint address to check
 */

import { LOOPBACK_ENDPOINT_HOSTS } from 'src/app/domain/constants/mcp-endpoint.constants';

export function isLoopbackEndpointUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }
  try {
    return LOOPBACK_ENDPOINT_HOSTS.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}
