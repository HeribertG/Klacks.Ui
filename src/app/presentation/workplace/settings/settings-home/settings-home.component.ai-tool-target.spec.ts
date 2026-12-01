// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { Subject } from 'rxjs';

import { SettingsHomeComponent } from './settings-home.component';
import { SettingsSectionHeaderComponent } from './settings-section-header/settings-section-header.component';
import { SettingsWorkSectionComponent } from './settings-work-section/settings-work-section.component';
import { SettingsComplianceSectionComponent } from './settings-compliance-section/settings-compliance-section.component';
import { SettingsKlacksySectionComponent } from './settings-klacksy-section/settings-klacksy-section.component';
import { SettingsExternalServicesSectionComponent } from './settings-external-services-section/settings-external-services-section.component';
import { AiToolConnectionsComponent } from '../ai-tool-connections/ai-tool-connections.component';
import { PersonalAccessTokensComponent } from '../personal-access-tokens/personal-access-tokens.component';
import { DataManagementSettingsService } from 'src/app/domain/services/settings/data-management-settings.service';
import { DataPersonalAccessTokenService } from 'src/app/infrastructure/api/settings/data-personal-access-token.service';
import { WorkplaceStateService } from 'src/app/application/services/workplace-state.service';
import { LocalStorageService } from 'src/app/infrastructure/storage/local-storage.service';
import { SavebarService } from 'src/app/presentation/services/savebar.service';
import { FeaturePluginStateService } from 'src/app/application/services/feature-plugin-state.service';
import { LayoutService } from 'src/app/presentation/services/layout.service';
import { SearchService } from 'src/app/application/services/search.service';
import { OnboardingService } from 'src/app/application/services/onboarding.service';
import { AuthorizationService } from 'src/app/application/services/authorization.service';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { EVENT_BUS_TOKEN } from 'src/app/domain/interfaces/event-bus.interface';
import { DomainEventType } from 'src/app/domain/events/domain-event-type.enum';
import { OAuthConnectionSettings } from 'src/app/domain/models/settings/oauth-connection-settings.model';

@Component({ selector: 'app-personal-access-tokens', template: '', standalone: true })
class PersonalAccessTokensStubComponent {}

describe('SettingsHomeComponent Klacksy target for the AI tool connections card', () => {
  let fixture: ComponentFixture<SettingsHomeComponent>;
  let root: HTMLElement;
  let expertModeStored: string;
  let klacksyTargets: Subject<{ target: string }>;

  const render = (prepare?: (component: SettingsHomeComponent) => void): void => {
    fixture = TestBed.createComponent(SettingsHomeComponent);
    prepare?.(fixture.componentInstance);
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  };

  const request = (target: string): void => {
    klacksyTargets.next({ target });
    fixture.detectChanges();
  };

  const clickSystemHeader = (): void => {
    const headers = root.querySelectorAll<HTMLElement>('.section-header');
    headers[headers.length - 1].click();
    fixture.detectChanges();
  };

  const card = (): HTMLElement | null => root.querySelector('app-ai-tool-connections');

  const activeTabId = (): string | null =>
    root.querySelector('#ai-tool-connections-tab-connect[aria-selected="true"], #ai-tool-connections-tab-tools[aria-selected="true"], #ai-tool-connections-tab-rules[aria-selected="true"]')
      ?.id ?? null;

  beforeEach(async () => {
    expertModeStored = 'true';
    klacksyTargets = new Subject<{ target: string }>();

    await TestBed.configureTestingModule({
      imports: [SettingsHomeComponent, TranslateModule.forRoot()],
      providers: [
        {
          provide: DataManagementSettingsService,
          useValue: {
            userAdmin: { refreshCurrentAccountId: vi.fn() },
            readData: vi.fn(),
            appSettings: { oauthConnectionSettings: signal(new OAuthConnectionSettings()) },
            settingsChangeTrigger: signal(0),
          },
        },
        { provide: DataPersonalAccessTokenService, useValue: { getMcpEndpoint: vi.fn(() => new Subject()) } },
        { provide: ToastShowService, useValue: { showSuccess: vi.fn(), showError: vi.fn() } },
        { provide: WorkplaceStateService, useValue: { setActiveManagerByRoute: vi.fn() } },
        { provide: LocalStorageService, useValue: { get: vi.fn(() => expertModeStored), set: vi.fn() } },
        { provide: SavebarService, useValue: { setSavebarVisibility: vi.fn() } },
        { provide: FeaturePluginStateService, useValue: { isPluginEnabled: vi.fn(() => true) } },
        { provide: AuthorizationService, useValue: { isAdmin: true } },
        { provide: LayoutService, useValue: { setContainerToNormalSize: vi.fn() } },
        { provide: SearchService, useValue: { setSearchVisibility: vi.fn() } },
        {
          provide: EVENT_BUS_TOKEN,
          useValue: {
            emit: vi.fn(),
            on: vi.fn((eventType: string) =>
              eventType === DomainEventType.KLACKSY_TARGET_REQUESTED ? klacksyTargets.asObservable() : new Subject(),
            ),
            onAny: vi.fn(() => new Subject()),
          },
        },
        { provide: OnboardingService, useValue: { isTourActive: () => false } },
      ],
    })
      .overrideComponent(SettingsHomeComponent, {
        set: {
          imports: [TranslateModule, FormsModule, SettingsSectionHeaderComponent, AiToolConnectionsComponent],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
        },
      })
      .overrideComponent(SettingsSectionHeaderComponent, {
        set: { imports: [TranslateModule], schemas: [CUSTOM_ELEMENTS_SCHEMA] },
      })
      .overrideComponent(SettingsWorkSectionComponent, { set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] } })
      .overrideComponent(SettingsComplianceSectionComponent, { set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] } })
      .overrideComponent(SettingsKlacksySectionComponent, { set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] } })
      .overrideComponent(SettingsExternalServicesSectionComponent, { set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] } })
      .overrideComponent(AiToolConnectionsComponent, {
        remove: { imports: [PersonalAccessTokensComponent] },
        add: { imports: [PersonalAccessTokensStubComponent] },
      })
      .compileComponents();
  });

  it('opens the rules tab when the card is already on screen', () => {
    render();
    expect(activeTabId()).toBe('ai-tool-connections-tab-connect');

    request('oauth-connections');

    expect(activeTabId()).toBe('ai-tool-connections-tab-rules');
  });

  it('opens the requested tab although the card is only rendered after the request (system section collapsed)', () => {
    render((component) => (component.sections['system'] = false));
    expect(card()).toBeNull();

    request('personal-access-tokens');

    expect(card()).not.toBeNull();
    expect(activeTabId()).toBe('ai-tool-connections-tab-tools');
  });

  it('opens the requested tab although the card is only rendered after the request (expert mode off)', () => {
    expertModeStored = 'false';
    render();
    expect(card()).toBeNull();

    request('oauth-connections');

    expect(card()).not.toBeNull();
    expect(activeTabId()).toBe('ai-tool-connections-tab-rules');
  });

  it('does not repeat an old request when the card is rendered again later', () => {
    render((component) => (component.sections['system'] = false));
    request('oauth-connections');
    expect(activeTabId()).toBe('ai-tool-connections-tab-rules');

    clickSystemHeader();
    expect(card()).toBeNull();
    clickSystemHeader();

    expect(card()).not.toBeNull();
    expect(activeTabId()).toBe('ai-tool-connections-tab-connect');
  });

  it('keeps the connect tab for the card host target', () => {
    render((component) => (component.sections['system'] = false));

    request('ai-tool-connections');

    expect(activeTabId()).toBe('ai-tool-connections-tab-connect');
  });
});
