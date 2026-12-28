import {beforeEach, describe, expect, test, vi} from 'vitest';
import * as core from '@actions/core';

import {Docker} from '@docker/actions-toolkit/lib/docker/docker.js';

import {logProxyConfiguration} from '../src/proxy.js';

vi.mock('@actions/core', () => ({
  info: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  debug: vi.fn()
}));

vi.mock('@docker/actions-toolkit/lib/docker/docker.js', () => ({
  Docker: {
    configFile: vi.fn()
  }
}));

function loggedArguments(): string {
  return JSON.stringify([...vi.mocked(core.info).mock.calls, ...vi.mocked(core.warning).mock.calls, ...vi.mocked(core.error).mock.calls, ...vi.mocked(core.debug).mock.calls]);
}

describe('proxy configuration diagnostics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test.each([undefined, {}, {proxies: {}}])('preserves the no-proxy diagnostic for %j', async config => {
    vi.mocked(Docker.configFile).mockReturnValue(config);

    await logProxyConfiguration();

    expect(Docker.configFile).toHaveBeenCalledTimes(1);
    expect(core.info).toHaveBeenCalledWith('No proxy configuration found');
    expect(loggedArguments()).toBe(JSON.stringify([['No proxy configuration found']]));
  });

  test('reports presence without forwarding authenticated proxy values', async () => {
    const config = {
      proxies: {
        default: {
          httpProxy: 'http://DUMMY_USER:DUMMY_PASSWORD@proxy.example.invalid:3128',
          httpsProxy: 'https://DUMMY_USER_TWO:DUMMY_PASSWORD_TWO@proxy-two.example.invalid:3129',
          ftpProxy: 'ftp://DUMMY_FTP_USER:DUMMY_FTP_PASSWORD@ftp.example.invalid:2121',
          noProxy: 'DUMMY_PRIVATE_HOST.example.invalid'
        }
      }
    };
    const original = JSON.stringify(config);
    vi.mocked(Docker.configFile).mockReturnValue(config);

    await logProxyConfiguration();

    expect(Docker.configFile).toHaveBeenCalledTimes(1);
    expect(core.info).toHaveBeenCalledWith('Proxy configuration found for 1 host');
    expect(loggedArguments()).toBe(JSON.stringify([['Proxy configuration found for 1 host']]));
    expect(JSON.stringify(config)).toBe(original);
  });

  test('counts hosts without forwarding host labels or arbitrary configuration keys', async () => {
    const config = {
      proxies: {
        'tcp://DUMMY_PRIVATE_DAEMON.example.invalid:2375': {
          allProxy: 'http://DUMMY_ALL_USER:DUMMY_ALL_PASSWORD@all.example.invalid:3128',
          DUMMY_PRIVATE_CONFIGURATION_KEY: 'DUMMY_PRIVATE_CONFIGURATION_VALUE'
        },
        default: {
          noProxy: 'DUMMY_PRIVATE_HOST.example.invalid'
        }
      }
    };
    const original = JSON.stringify(config);
    vi.mocked(Docker.configFile).mockReturnValue(config);

    await logProxyConfiguration();

    expect(Docker.configFile).toHaveBeenCalledTimes(1);
    expect(core.info).toHaveBeenCalledWith('Proxy configuration found for 2 hosts');
    expect(loggedArguments()).toBe(JSON.stringify([['Proxy configuration found for 2 hosts']]));
    expect(JSON.stringify(config)).toBe(original);
  });

  test('does not serialize JSON-derived non-string or nested proxy properties', async () => {
    const config = JSON.parse('{"proxies":{"DUMMY_PRIVATE_DAEMON":{"httpProxy":["DUMMY_ARRAY_CREDENTIAL",3128],"DUMMY_UNKNOWN":{"nested":["DUMMY_NESTED_CREDENTIAL",true,null]}}}}');
    const original = JSON.stringify(config);
    vi.mocked(Docker.configFile).mockReturnValue(config);

    await logProxyConfiguration();

    expect(Docker.configFile).toHaveBeenCalledTimes(1);
    expect(core.info).toHaveBeenCalledWith('Proxy configuration found for 1 host');
    expect(loggedArguments()).toBe(JSON.stringify([['Proxy configuration found for 1 host']]));
    expect(JSON.stringify(config)).toBe(original);
  });

  test('reports a generic reader failure without the error or configuration path', async () => {
    vi.mocked(Docker.configFile).mockImplementation(() => {
      throw new SyntaxError('DUMMY_CONFIG_PATH/config.json: Unexpected token near DUMMY_CONFIG_CREDENTIAL');
    });

    await logProxyConfiguration();

    expect(Docker.configFile).toHaveBeenCalledTimes(1);
    expect(core.info).not.toHaveBeenCalled();
    expect(core.warning).toHaveBeenCalledWith('Unable to read Docker proxy configuration');
    expect(loggedArguments()).toBe(JSON.stringify([['Unable to read Docker proxy configuration']]));
  });
});
