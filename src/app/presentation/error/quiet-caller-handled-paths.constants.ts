// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Request paths whose failure the caller reports or ignores itself (background polls and page-handled user actions).
 * The response interceptor lets such an error pass through without a toast and without clearing the unsaved-changes flag.
 * A request counts as quiet when its URL contains one of these paths.
 * @param QUIET_CALLER_HANDLED_PATHS - Path or path segment of every quiet caller-handled request
 */

import { AUTOFILL_RUNS_ACTIVE_PATH } from 'src/app/domain/constants/autofill-run-presence.constants';
import { EXPLAIN_OFFERS_PATH } from 'src/app/domain/constants/explain-offer.constants';
import { ERP_DROP_FOLDER_PATH, ERP_DROP_POINT_FILES_PATH } from 'src/app/domain/constants/erp-import-file.constants';
import { PLAYGROUND_STATUS_PATH } from 'src/app/domain/constants/playground.constants';
import { ACCOUNT_LOGOUT_PATH } from 'src/app/domain/constants/auth-request.constants';
import { STAND_IN_API_PATH } from 'src/app/domain/constants/stand-in.constants';
import { DIRECTORY_ACCOUNTS_API_SEGMENT } from 'src/app/domain/constants/identity-provider.constants';
import { ENGINE_UPGRADE_API_PATH } from 'src/app/domain/constants/engine-upgrade.constants';
import { MCP_ENDPOINT_PATH } from 'src/app/domain/constants/mcp-endpoint.constants';
import { SETUP_FIRST_START_STATUS_API_SEGMENT } from 'src/app/domain/constants/setup.constants';
import { KLARA_CONNECTOR_API_PATH } from 'src/app/domain/constants/klara-connector.constants';

const KNOWLEDGE_INDEX_SYNC_STATUS_PATH = 'knowledge-index/sync-status';

export const QUIET_CALLER_HANDLED_PATHS: readonly string[] = [
  KNOWLEDGE_INDEX_SYNC_STATUS_PATH,
  AUTOFILL_RUNS_ACTIVE_PATH,
  EXPLAIN_OFFERS_PATH,
  ERP_DROP_POINT_FILES_PATH,
  ERP_DROP_FOLDER_PATH,
  PLAYGROUND_STATUS_PATH,
  ACCOUNT_LOGOUT_PATH,
  STAND_IN_API_PATH,
  SETUP_FIRST_START_STATUS_API_SEGMENT,
  DIRECTORY_ACCOUNTS_API_SEGMENT,
  ENGINE_UPGRADE_API_PATH,
  MCP_ENDPOINT_PATH,
  KLARA_CONNECTOR_API_PATH,
];
