// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Clipboard } from '@angular/cdk/clipboard';
import { TranslateModule } from '@ngx-translate/core';
import { Subject, throwError } from 'rxjs';
import { AiToolConnectionsComponent } from './ai-tool-connections.component';
import { PersonalAccessTokensComponent } from '../personal-access-tokens/personal-access-tokens.component';
import { DataPersonalAccessTokenService } from 'src/app/infrastructure/api/settings/data-personal-access-token.service';
import { DataManagementSettingsService } from 'src/app/domain/services/settings/data-management-settings.service';
import { ToastShowService } from 'src/app/presentation/toast/toast-show.service';
import { IMcpEndpoint } from 'src/app/domain/models/settings/mcp-endpoint.interface';
import { IOAuthConnectionSettings } from 'src/app/domain/models/settings/oauth-connection-settings.interface';
import { OAuthConnectionSettings } from 'src/app/domain/models/settings/oauth-connection-settings.model';

@Component({ selector: 'app-personal-access-tokens', template: '', standalone: true })
class PersonalAccessTokensStubComponent {}

describe('AiToolConnectionsComponent', () => {
  let fixture: ComponentFixture<AiToolConnectionsComponent>;
  let root: HTMLElement;
  let response: Subject<IMcpEndpoint>;
  let getMcpEndpoint: ReturnType<typeof vi.fn>;
  let settings: WritableSignal<IOAuthConnectionSettings>;
  let clipboard: { copy: ReturnType<typeof vi.fn> };
  let toast: { showSuccess: ReturnType<typeof vi.fn>; showError: ReturnType<typeof vi.fn> };
  let handledCount: number;

  const element = <T extends HTMLElement>(selector: string): T | null => root.querySelector<T>(selector);

  const tab = (name: string): HTMLElement => element(`#ai-tool-connections-tab-${name}`) as HTMLElement;

  const loadAddress = (url: string): void => {
    response.next({ url });
    fixture.detectChanges();
  };

  const requestTarget = (target: string | null): void => {
    fixture.componentRef.setInput('requestedTarget', target);
    fixture.detectChanges();
  };

  const render = (requestedTarget: string | null = null): void => {
    fixture = TestBed.createComponent(AiToolConnectionsComponent);
    fixture.componentRef.setInput('requestedTarget', requestedTarget);
    fixture.componentInstance.requestHandled.subscribe(() => handledCount++);
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    response = new Subject<IMcpEndpoint>();
    getMcpEndpoint = vi.fn(() => response);
    settings = signal<IOAuthConnectionSettings>(new OAuthConnectionSettings());
    clipboard = { copy: vi.fn(() => true) };
    toast = { showSuccess: vi.fn(), showError: vi.fn() };
    handledCount = 0;

    await TestBed.configureTestingModule({
      imports: [AiToolConnectionsComponent, TranslateModule.forRoot()],
      providers: [
        { provide: DataPersonalAccessTokenService, useValue: { getMcpEndpoint } },
        {
          provide: DataManagementSettingsService,
          useValue: { appSettings: { oauthConnectionSettings: settings }, settingsChangeTrigger: signal(0) },
        },
        { provide: Clipboard, useValue: clipboard },
        { provide: ToastShowService, useValue: toast },
      ],
    })
      .overrideComponent(AiToolConnectionsComponent, {
        remove: { imports: [PersonalAccessTokensComponent] },
        add: { imports: [PersonalAccessTokensStubComponent] },
      })
      .compileComponents();

    render();
  });

  describe('tabs', () => {
    it('opens on the connect tab and renders its three tabs in order', () => {
      const tabs = Array.from(root.querySelectorAll('[role="tab"]')).map((node) => node.id);

      expect(tabs).toEqual(['ai-tool-connections-tab-connect', 'ai-tool-connections-tab-tools', 'ai-tool-connections-tab-rules']);
      expect(fixture.componentInstance.activeTab()).toBe('connect');
      expect(element('#ai-tool-connections-connect')).not.toBeNull();
      expect(element('app-personal-access-tokens')).toBeNull();
      expect(element('app-oauth-connection-settings')).toBeNull();
    });

    it('shows one card headline and none of the embedded components', () => {
      expect(root.querySelectorAll('.container-header').length).toBe(1);
      expect(element('#ai-tool-connections-header')?.textContent?.trim()).toBe('setting.aiToolConnections.headline');
    });

    it('switches to the token list in the second tab and to the rules in the third', () => {
      tab('tools').click();
      fixture.detectChanges();

      expect(element('app-personal-access-tokens')).not.toBeNull();
      expect(element('#ai-tool-connections-connect')).toBeNull();
      expect(tab('tools').getAttribute('aria-selected')).toBe('true');
      expect(tab('connect').getAttribute('aria-selected')).toBe('false');

      tab('rules').click();
      fixture.detectChanges();

      expect(element('app-oauth-connection-settings')).not.toBeNull();
      expect(element('app-personal-access-tokens')).toBeNull();
      expect(tab('rules').getAttribute('aria-selected')).toBe('true');
    });

    it.each(['Enter', ' '])('switches tabs with the keyboard key "%s" and keeps the page from scrolling', (key) => {
      const event = new KeyboardEvent('keydown', { key, cancelable: true });

      tab('rules').dispatchEvent(event);
      fixture.detectChanges();

      expect(fixture.componentInstance.activeTab()).toBe('rules');
      expect(event.defaultPrevented).toBe(true);
    });

    it('labels the tab panel by the active tab', () => {
      expect(element('#ai-tool-connections-panel')?.getAttribute('role')).toBe('tabpanel');
      expect(element('#ai-tool-connections-panel')?.getAttribute('aria-labelledby')).toBe('ai-tool-connections-tab-connect');

      tab('tools').click();
      fixture.detectChanges();

      expect(element('#ai-tool-connections-panel')?.getAttribute('aria-labelledby')).toBe('ai-tool-connections-tab-tools');
    });

    it('carries the Klacksy markers of the former cards on the tab links', () => {
      expect(tab('tools').getAttribute('data-klacksy-target')).toBe('personal-access-tokens');
      expect(tab('tools').getAttribute('data-klacksy-label-key')).toBe('settings.personalAccessTokens');
      expect(tab('rules').getAttribute('data-klacksy-target')).toBe('oauth-connections');
      expect(tab('rules').getAttribute('data-klacksy-label-key')).toBe('settings.oauthConnections');
      expect(tab('rules').getAttribute('data-klacksy-required-permission')).toBe('Admin');
    });
  });

  describe('Klacksy targets', () => {
    it('opens the tokens tab for the former token card target', () => {
      requestTarget('personal-access-tokens');

      expect(fixture.componentInstance.activeTab()).toBe('tools');
      expect(element('app-personal-access-tokens')).not.toBeNull();
    });

    it('opens the rules tab for the former OAuth card target', () => {
      requestTarget('oauth-connections');

      expect(fixture.componentInstance.activeTab()).toBe('rules');
      expect(element('app-oauth-connection-settings')).not.toBeNull();
    });

    it('opens the requested tab when the card is created after the request', () => {
      render('oauth-connections');

      expect(fixture.componentInstance.activeTab()).toBe('rules');
      expect(element('app-oauth-connection-settings')).not.toBeNull();
      expect(element('#ai-tool-connections-connect')).toBeNull();
    });

    it('keeps the current tab for the card host target and for unrelated targets', () => {
      requestTarget('oauth-connections');

      requestTarget('ai-tool-connections');
      requestTarget('erp-drop-points');

      expect(fixture.componentInstance.activeTab()).toBe('rules');
    });

    it('reports every requested target as handled, also those that open no tab', () => {
      requestTarget('oauth-connections');
      requestTarget('erp-drop-points');

      expect(handledCount).toBe(2);
    });

    it('does not report anything while no target is requested', () => {
      requestTarget(null);

      expect(handledCount).toBe(0);
    });

    it('opens the tab again for a repeated request after the user switched tabs', () => {
      requestTarget('oauth-connections');
      tab('connect').click();
      requestTarget(null);
      requestTarget('oauth-connections');

      expect(fixture.componentInstance.activeTab()).toBe('rules');
    });
  });

  describe('connect tab', () => {
    it('requests the address once when the card is created', () => {
      expect(getMcpEndpoint).toHaveBeenCalledTimes(1);
    });

    it('shows the address read-only and enables the copy button once it is loaded', () => {
      const input = element<HTMLInputElement>('#ai-tool-connections-address') as HTMLInputElement;
      expect(input.value).toBe('');
      expect(input.getAttribute('aria-busy')).toBe('true');
      expect((element('#ai-tool-connections-copy-btn') as HTMLButtonElement).disabled).toBe(true);

      loadAddress('https://klacks.example.com/mcp');

      expect(input.value).toBe('https://klacks.example.com/mcp');
      expect(input.readOnly).toBe(true);
      expect(input.getAttribute('aria-busy')).toBe('false');
      expect((element('#ai-tool-connections-copy-btn') as HTMLButtonElement).disabled).toBe(false);
      expect(element('#ai-tool-connections-address-error')).toBeNull();
    });

    it('copies the address and confirms with a translated success toast', () => {
      loadAddress('https://klacks.example.com/mcp');

      (element('#ai-tool-connections-copy-btn') as HTMLButtonElement).click();

      expect(clipboard.copy).toHaveBeenCalledWith('https://klacks.example.com/mcp');
      expect(toast.showSuccess).toHaveBeenCalledWith('setting.aiToolConnections.connect.copied', 'TOAST_SUCCESS');
    });

    it('shows no success toast when the browser refuses to copy', () => {
      clipboard.copy.mockReturnValue(false);
      loadAddress('https://klacks.example.com/mcp');

      (element('#ai-tool-connections-copy-btn') as HTMLButtonElement).click();

      expect(toast.showSuccess).not.toHaveBeenCalled();
    });

    it('does not copy before an address is loaded', () => {
      fixture.componentInstance.onCopyAddress();

      expect(clipboard.copy).not.toHaveBeenCalled();
      expect(toast.showSuccess).not.toHaveBeenCalled();
    });

    it('shows a visible error text and no address when loading fails, without a toast of its own', () => {
      getMcpEndpoint.mockReturnValue(throwError(() => new Error('offline')));
      expect(element('#ai-tool-connections-address-error')).toBeNull();

      render();

      expect(getMcpEndpoint).toHaveBeenCalledTimes(2);
      expect(element('#ai-tool-connections-address-error')?.getAttribute('role')).toBe('alert');
      expect(element('#ai-tool-connections-address-error')?.textContent?.trim()).toBe(
        'setting.aiToolConnections.connect.address-error',
      );
      expect((element('#ai-tool-connections-address') as HTMLInputElement).value).toBe('');
      expect((element('#ai-tool-connections-copy-btn') as HTMLButtonElement).disabled).toBe(true);
      expect(toast.showError).not.toHaveBeenCalled();
    });

    it.each(['http://localhost:5001/mcp', 'https://127.0.0.1/mcp', 'http://[::1]:5000/mcp'])(
      'shows the loopback hint for %s',
      (url) => {
        loadAddress(url);

        expect(element('#ai-tool-connections-loopback-hint')).not.toBeNull();
      },
    );

    it('shows no loopback hint for a public address or while the address is still loading', () => {
      expect(element('#ai-tool-connections-loopback-hint')).toBeNull();

      loadAddress('https://klacks.example.com/mcp');

      expect(element('#ai-tool-connections-loopback-hint')).toBeNull();
    });

    it('describes both ways to connect', () => {
      expect(element('#ai-tool-connections-internet .block-title')?.textContent?.trim()).toBe(
        'setting.aiToolConnections.connect.internet-title',
      );
      expect(element('#ai-tool-connections-local .block-title')?.textContent?.trim()).toBe(
        'setting.aiToolConnections.connect.local-title',
      );
    });

    it('shows the notice only while the sign-in page is switched off and follows the rules live', () => {
      expect(element('#ai-tool-connections-off-notice')).toBeNull();

      settings.set({ ...new OAuthConnectionSettings(), mode: 'off' });
      fixture.detectChanges();

      expect(element('#ai-tool-connections-off-notice')?.getAttribute('role')).toBe('status');

      settings.set(new OAuthConnectionSettings());
      fixture.detectChanges();

      expect(element('#ai-tool-connections-off-notice')).toBeNull();
    });
  });

  describe('lifecycle', () => {
    it('stops listening to a pending address request once the card is destroyed', () => {
      expect(response.observed).toBe(true);

      fixture.destroy();

      expect(response.observed).toBe(false);
    });
  });
});
