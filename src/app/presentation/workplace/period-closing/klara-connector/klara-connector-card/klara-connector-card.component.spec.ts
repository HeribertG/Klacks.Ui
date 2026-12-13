// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { KlaraConnectorCardComponent } from './klara-connector-card.component';
import { KlaraConnectorService } from 'src/app/domain/services/period-closing/klara-connector.service';
import { KlaraEmployeeNumberField } from 'src/app/domain/models/period-closing/klara/klara-employee-number-field';
import { PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE } from 'src/app/domain/constants/playground.constants';
import { KlaraNotVerifiedBannerComponent } from '../klara-not-verified-banner/klara-not-verified-banner.component';
import { klaraSettings } from 'src/app/shared/testing/klara-connector.testing';

describe('KlaraConnectorCardComponent', () => {
  let fixture: ComponentFixture<KlaraConnectorCardComponent>;
  let component: KlaraConnectorCardComponent;
  let klara: { getSettings: ReturnType<typeof vi.fn> };

  const create = (): void => {
    TestBed.configureTestingModule({
      imports: [KlaraConnectorCardComponent, TranslateModule.forRoot()],
      providers: [{ provide: KlaraConnectorService, useValue: klara }],
    });
    TestBed.overrideComponent(KlaraConnectorCardComponent, {
      set: { imports: [TranslateModule, KlaraNotVerifiedBannerComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    });
    fixture = TestBed.createComponent(KlaraConnectorCardComponent);
    component = fixture.componentInstance;
  };

  beforeEach(() => {
    klara = { getSettings: vi.fn() };
  });

  it('is configured only with a stored key and a chosen number field', () => {
    klara.getSettings.mockReturnValue(of(klaraSettings({ apiKeySet: true })));
    create();
    fixture.detectChanges();
    expect(component.isConfigured()).toBe(false);

    component.onSettingsChanged(klaraSettings({ apiKeySet: true, employeeNumberField: KlaraEmployeeNumberField.EmployeeNumber }));
    expect(component.isConfigured()).toBe(true);
  });

  it('shows the not-verified warning above every tab', () => {
    klara.getSettings.mockReturnValue(of(klaraSettings()));
    create();
    fixture.detectChanges();

    for (const tab of component.tabs) {
      component.setTab(tab);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-klara-not-verified-banner')).not.toBeNull();
    }
  });

  it('only explains the playground block instead of offering a reload', () => {
    klara.getSettings.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403, error: { errorCode: PLAYGROUND_FEATURE_BLOCKED_ERROR_CODE } })),
    );
    create();
    fixture.detectChanges();

    expect(component.playgroundBlocked()).toBe(true);
    expect(component.loadErrorKey()).toBe('klara.error.playground');
    expect(fixture.nativeElement.querySelector('#klara-connector-reload')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-klara-not-verified-banner')).not.toBeNull();
  });
});
