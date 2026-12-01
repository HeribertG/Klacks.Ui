// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

import { isLoopbackEndpointUrl } from './loopback-endpoint.helper';

describe('isLoopbackEndpointUrl', () => {
  it.each([
    'http://localhost:5001/mcp',
    'https://localhost/mcp',
    'http://LOCALHOST/mcp',
    'http://127.0.0.1:5000/mcp',
    'https://127.0.0.1/mcp',
    'http://[::1]:5000/mcp',
    'https://[::1]/mcp',
  ])('treats %s as a loopback address', (url) => {
    expect(isLoopbackEndpointUrl(url)).toBe(true);
  });

  it.each([
    'https://klacks.example.com/mcp',
    'https://klacks.example.com:8443/mcp',
    'https://192.168.1.20/mcp',
    'https://localhost.example.com/mcp',
    'https://example.com/localhost',
    'https://user@evil.example.com/mcp?host=localhost',
  ])('does not treat %s as a loopback address', (url) => {
    expect(isLoopbackEndpointUrl(url)).toBe(false);
  });

  it.each([null, undefined, '', 'not a url', '/mcp'])('does not treat %s as a loopback address', (url) => {
    expect(isLoopbackEndpointUrl(url)).toBe(false);
  });
});
