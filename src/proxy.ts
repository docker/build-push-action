import * as core from '@actions/core';

import {Docker} from '@docker/actions-toolkit/lib/docker/docker.js';

import {ConfigFile} from '@docker/actions-toolkit/lib/types/docker/docker.js';

export async function logProxyConfiguration(): Promise<void> {
  let dockerConfig: ConfigFile | undefined;
  try {
    dockerConfig = await Docker.configFile();
  } catch {
    // Reader errors can include configuration paths or excerpts containing credentials.
    core.warning('Unable to read Docker proxy configuration');
    return;
  }

  // Proxy values, host labels and configuration keys can contain sensitive data.
  const proxyCount = Object.keys(dockerConfig?.proxies ?? {}).length;
  if (proxyCount > 0) {
    core.info(`Proxy configuration found for ${proxyCount} host${proxyCount === 1 ? '' : 's'}`);
  } else {
    core.info('No proxy configuration found');
  }
}
