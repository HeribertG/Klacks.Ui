// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Constants of the MCP endpoint address the settings card shows for connecting AI tools.
 * @param MCP_ENDPOINT_PATH - Backend path of the read endpoint returning the public MCP address (also a quiet caller-handled path)
 * @param MCP_ENDPOINT_LOAD_STATE - Load states of the address: loading, loaded or failed
 * @param LOOPBACK_ENDPOINT_HOSTS - Host names that only the computer running Klacks can reach
 */

export const MCP_ENDPOINT_PATH = 'personal-access-tokens/mcp-endpoint';

export const MCP_ENDPOINT_LOAD_STATE = {
  Loading: 'loading',
  Loaded: 'loaded',
  Failed: 'failed',
} as const;

export const LOOPBACK_ENDPOINT_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);
