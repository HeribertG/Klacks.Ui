// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Result of the KLARA connection test, which only reads the employee list (backend KlaraConnectionTestResultDto).
 */
export interface KlaraConnectionTestResult {
  succeeded: boolean;
  httpStatus: number | null;
  employeeCount: number;
  message: string | null;
}
