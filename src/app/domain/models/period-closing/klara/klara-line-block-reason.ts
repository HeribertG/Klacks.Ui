// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Why a line of the KLARA dry run is not sent (backend KlaraLineBlockReason); None marks a sendable line.
 */
export enum KlaraLineBlockReason {
  None = 0,
  UnmappedWageType = 1,
  UnitMismatch = 2,
  QuantityNotPositive = 3,
  EmployeeNotFound = 4,
  EmployeeAmbiguous = 5,
  EmployeeNotActive = 6,
  NoPayslip = 7,
  PayslipRejected = 8,
  PayslipMonthMismatch = 9,
  CodeNotAddable = 10,
  QuantityNotEditable = 11,
  AlreadySent = 12,
  EarlierSendUncertain = 13,
  SupplementNotSent = 14,
}
