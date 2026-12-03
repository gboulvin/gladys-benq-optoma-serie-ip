// -----------------------------------------------------------------------------
// Scene actions: commands a scene author places in a scene. Declared in the
// manifest `scene_actions` field, handled here by the same `key`, registered
// by index.js with `gladys.onSceneAction`. Fields arrive resolved; a throw
// fails THIS action only; the resolved object holds the declared `outputs`.
// A scene action never fires a scene event (that would loop through the
// integration): the poll reports what changed.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { FEATURE, clientFor, projector } from './devices/projector.js';
import { pollNow } from './poll.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_power(gladys, { fields, config }) {
    const on = fields.state === 'on';
    logger.info(`Scene action set_power <- ${fields.state}`);
    await projector.onSetValue(gladys, {
      feature: { external_id: projector.featureId(gladys, FEATURE.POWER) },
      value: on ? 1 : 0,
      config,
    });
    return { power: on };
  },

  async set_source(gladys, { fields, config }) {
    logger.info(`Scene action set_source <- ${fields.source}`);
    await clientFor(config).setSource(fields.source);
    await gladys.publishState(projector.featureId(gladys, FEATURE.SOURCE), {
      text: fields.source,
    });
    return { source: fields.source };
  },

  // Read the projector right now instead of waiting for the next poll.
  async refresh_status(gladys, { config }) {
    logger.info('Scene action refresh_status');
    try {
      await pollNow(gladys, config);
      return { reachable: true };
    } catch (err) {
      logger.warn(`refresh_status failed: ${err.message}`);
      return { reachable: false };
    }
  },
};
