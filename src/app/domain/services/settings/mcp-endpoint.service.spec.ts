// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { McpEndpointService } from './mcp-endpoint.service';
import { DataPersonalAccessTokenService } from 'src/app/infrastructure/api/settings/data-personal-access-token.service';
import { IMcpEndpoint } from 'src/app/domain/models/settings/mcp-endpoint.interface';
import { MCP_ENDPOINT_LOAD_STATE } from 'src/app/domain/constants/mcp-endpoint.constants';

describe('McpEndpointService', () => {
  let getMcpEndpoint: ReturnType<typeof vi.fn>;
  let response: Subject<IMcpEndpoint>;

  const create = (): McpEndpointService => TestBed.inject(McpEndpointService);

  beforeEach(() => {
    response = new Subject<IMcpEndpoint>();
    getMcpEndpoint = vi.fn(() => response);
    TestBed.configureTestingModule({
      providers: [McpEndpointService, { provide: DataPersonalAccessTokenService, useValue: { getMcpEndpoint } }],
    });
  });

  it('starts in the loading state without an address', () => {
    const service = create();

    expect(service.state()).toBe(MCP_ENDPOINT_LOAD_STATE.Loading);
    expect(service.url()).toBe('');
    expect(service.isLoopback()).toBe(false);
  });

  it('holds the loaded address and marks the state as loaded', () => {
    const service = create();

    service.load();
    response.next({ url: 'https://klacks.example.com/mcp' });

    expect(service.url()).toBe('https://klacks.example.com/mcp');
    expect(service.state()).toBe(MCP_ENDPOINT_LOAD_STATE.Loaded);
    expect(service.isLoopback()).toBe(false);
  });

  it('flags a loopback address', () => {
    const service = create();

    service.load();
    response.next({ url: 'http://localhost:5001/mcp' });

    expect(service.isLoopback()).toBe(true);
  });

  it('fails when the request fails and clears an earlier address', () => {
    const service = create();
    service.load();
    response.next({ url: 'https://klacks.example.com/mcp' });
    getMcpEndpoint.mockReturnValue(throwError(() => new Error('offline')));

    service.load();

    expect(service.state()).toBe(MCP_ENDPOINT_LOAD_STATE.Failed);
    expect(service.url()).toBe('');
  });

  it.each([{ url: '' }, null])('fails when the server answers without an address (%j)', (body) => {
    const service = create();

    service.load();
    response.next(body as unknown as IMcpEndpoint);

    expect(service.state()).toBe(MCP_ENDPOINT_LOAD_STATE.Failed);
    expect(service.url()).toBe('');
  });

  it('ignores the answer of a superseded request', () => {
    const first = new Subject<IMcpEndpoint>();
    const second = new Subject<IMcpEndpoint>();
    getMcpEndpoint.mockReturnValueOnce(first).mockReturnValueOnce(second);
    const service = create();

    service.load();
    service.load();
    first.next({ url: 'https://old.example.com/mcp' });
    second.next({ url: 'https://new.example.com/mcp' });

    expect(service.url()).toBe('https://new.example.com/mcp');
  });

  it('stops listening to a running request once its owner is destroyed', () => {
    const service = create();
    service.load();
    expect(response.observed).toBe(true);

    TestBed.resetTestingModule();

    expect(response.observed).toBe(false);
  });
});
