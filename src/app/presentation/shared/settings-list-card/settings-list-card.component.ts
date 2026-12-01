// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import {
  Component,
  ChangeDetectionStrategy,
  input,
  output
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { SearchInputComponent } from 'src/app/presentation/shared/search-input/search-input.component';

@Component({
  selector: 'app-settings-list-card',
  templateUrl: './settings-list-card.component.html',
  styleUrls: ['./settings-list-card.component.scss'],
  standalone: true,
  imports: [CommonModule, SearchInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsListCardComponent {
  readonly headline = input('');
  readonly showHeadline = input(true);
  readonly addLabel = input('Hinzufügen');
  readonly showAddButton = input(true);
  readonly showHeader = input(false);
  readonly idPrefix = input('settings-list');
  readonly showSearchInHeader = input(false);
  readonly searchPlaceholderKey = input('placeholder.search');
  readonly addClick = output<void>();
  readonly headerSearchChange = output<string>();

  onAddClick(): void {
    this.addClick.emit();
  }
}
