// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { SettingsListCardComponent } from './settings-list-card.component';

@Component({
  selector: 'app-settings-list-card-test-host',
  standalone: true,
  imports: [SettingsListCardComponent],
  template: `
    <app-settings-list-card idPrefix="test-card" headline="Card title" [showHeadline]="showHeadline()">
      <button headerAction id="test-header-action" type="button">Action</button>
      <div rows id="test-row">Row</div>
    </app-settings-list-card>
  `,
})
class SettingsListCardTestHostComponent {
  readonly showHeadline = signal(true);
}

describe('SettingsListCardComponent headline', () => {
  let fixture: ComponentFixture<SettingsListCardTestHostComponent>;
  let root: HTMLElement;

  const render = (showHeadline: boolean): void => {
    fixture.componentInstance.showHeadline.set(showHeadline);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsListCardTestHostComponent, TranslateModule.forRoot()],
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsListCardTestHostComponent);
    root = fixture.nativeElement as HTMLElement;
  });

  it('shows the headline, the separator line, the header action and the rows by default', () => {
    render(true);

    expect(root.querySelector('#test-card-header')?.textContent?.trim()).toBe('Card title');
    expect(root.querySelector('.container-line')).not.toBeNull();
    expect(root.querySelector('#test-header-action')).not.toBeNull();
    expect(root.querySelector('#test-row')).not.toBeNull();
  });

  it('hides only the headline and the separator line when showHeadline is false', () => {
    render(false);

    expect(root.querySelector('#test-card-header')).toBeNull();
    expect(root.querySelector('.container-line')).toBeNull();
    expect(root.querySelector('#test-header-action')).not.toBeNull();
    expect(root.querySelector('#test-row')).not.toBeNull();
  });

  it('brings the headline and the separator line back when showHeadline turns true again', () => {
    render(false);
    render(true);

    expect(root.querySelector('#test-card-header')).not.toBeNull();
    expect(root.querySelector('.container-line')).not.toBeNull();
  });
});
