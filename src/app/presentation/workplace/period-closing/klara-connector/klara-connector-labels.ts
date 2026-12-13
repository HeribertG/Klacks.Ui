// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Translation keys of the KLARA enum values shown in the connector views; the key ends with the enum member name.
 * @param reason - Why a dry-run line is not sent
 * @param outcome - What happened to a line of a send run
 * @param state - State of a send-ledger row
 * @param unit - Unit of a quantity
 */

import { KlaraLineBlockReason } from 'src/app/domain/models/period-closing/klara/klara-line-block-reason';
import { KlaraSendLineOutcome } from 'src/app/domain/models/period-closing/klara/klara-send-line-outcome';
import { KlaraLedgerState } from 'src/app/domain/models/period-closing/klara/klara-ledger-state';
import { KlaraQuantityUnit } from 'src/app/domain/models/period-closing/klara/klara-quantity-unit';

export function klaraBlockReasonKey(reason: KlaraLineBlockReason): string {
  return `klara.blockReason.${KlaraLineBlockReason[reason]}`;
}

export function klaraOutcomeKey(outcome: KlaraSendLineOutcome): string {
  return `klara.outcome.${KlaraSendLineOutcome[outcome]}`;
}

export function klaraLedgerStateKey(state: KlaraLedgerState): string {
  return `klara.ledgerState.${KlaraLedgerState[state]}`;
}

export function klaraUnitKey(unit: KlaraQuantityUnit): string {
  return unit === KlaraQuantityUnit.Days ? 'klara.unit.days' : 'klara.unit.hours';
}
