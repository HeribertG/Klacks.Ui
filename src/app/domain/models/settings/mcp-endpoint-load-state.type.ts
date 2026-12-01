// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { MCP_ENDPOINT_LOAD_STATE } from 'src/app/domain/constants/mcp-endpoint.constants';

export type McpEndpointLoadState = (typeof MCP_ENDPOINT_LOAD_STATE)[keyof typeof MCP_ENDPOINT_LOAD_STATE];
