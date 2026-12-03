// -----------------------------------------------------------------------------
// Device type: PROJECTOR (BenQ / Optoma), controlled over the local network.
//
// One integration drives one projector, described by the configuration. Its
// features: power (controllable), picture mute (controllable), lamp hours and
// current input (read-only). The input is changed through the `set_source`
// scene action or the dashboard widget.
//
// Scene triggers are fired from what the POLL observes (a change made with the
// remote control, a projector that stops answering). Commands sent by Gladys
// update the remembered state first, so they fire nothing: a scene that
// reacts to a power change and switches the projector would loop otherwise.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { createProjector, tcpSend } from '../projector.js';

const DEVICE_TYPE = 'projector';
const logger = createLogger({ name: DEVICE_TYPE });

// Unique, stable id: the configuration describes a single projector, so the
// device survives a change of IP address or brand.
const PLATFORM_DEVICE_ID = 'projector-1';

export const FEATURE = {
  POWER: 'power',
  MUTE: 'mute',
  SOURCE: 'source',
  LAMP_HOURS: 'lamp-hours',
};

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRIGGERS = {
  POWER_CHANGED: 'power_changed',
  SOURCE_CHANGED: 'source_changed',
  UNREACHABLE: 'projector_unreachable',
};

// Swappable transport (tests inject a fake projector).
let transport = tcpSend;
export function setTransport(send) {
  transport = send ?? tcpSend;
}

export const clientFor = (config) => createProjector(config, transport);

// What the integration last knew; `undefined` until the first successful poll.
const known = { power: undefined, source: undefined, reachable: undefined };
export function resetKnownState() {
  Object.assign(known, { power: undefined, source: undefined, reachable: undefined });
}
export const lastKnown = () => ({ ...known });

async function publishNumber(gladys, id, value) {
  if (value !== null) await gladys.publishState(id, value);
}

export const projector = {
  key: DEVICE_TYPE,
  sceneTriggers: Object.values(TRIGGERS),

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  featureId(gladys, feature) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(feature);
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: config.brand === 'benq' ? 'BenQ projector' : 'Optoma projector',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Power',
          external_id: ids.feature(FEATURE.POWER),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Picture mute',
          external_id: ids.feature(FEATURE.MUTE),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Input',
          external_id: ids.feature(FEATURE.SOURCE),
          category: DEVICE_FEATURE_CATEGORIES.TEXT,
          type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
          // A text feature has no range, but the columns are NOT NULL.
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
        {
          name: 'Lamp hours',
          external_id: ids.feature(FEATURE.LAMP_HOURS),
          category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
          type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
          unit: DEVICE_FEATURE_UNITS.HOURS,
          min: 0,
          max: 100000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  async onSetValue(gladys, { feature, value, config }) {
    const client = clientFor(config);
    const on = value === 1;
    if (feature.external_id === projector.featureId(gladys, FEATURE.POWER)) {
      logger.info(`Power command: ${on ? 'ON' : 'OFF'}`);
      await client.setPower(on);
      known.power = on;
    } else if (feature.external_id === projector.featureId(gladys, FEATURE.MUTE)) {
      logger.info(`Picture mute command: ${on ? 'ON' : 'OFF'}`);
      await client.setMute(on);
    } else {
      throw new Error(`Feature ${feature.external_id} is read-only`);
    }
    // has_feedback: publish the state the command produced.
    await gladys.publishState(feature.external_id, on ? 1 : 0);
  },

  // Read the projector and publish what changed. A failed connection fires the
  // `projector_unreachable` trigger once per outage, then rethrows so the poll
  // is reported as failed.
  async onPoll(gladys, config) {
    const client = clientFor(config);
    let power;
    try {
      power = await client.getPower();
    } catch (err) {
      if (known.reachable !== false) {
        known.reachable = false;
        await gladys.publishSceneEvent(TRIGGERS.UNREACHABLE, {
          device: projector.deviceExternalId(gladys),
          brand: config.brand,
        });
      }
      throw err;
    }
    known.reachable = true;
    if (power === null) return;

    const deviceId = projector.deviceExternalId(gladys);
    const powerChanged = known.power !== undefined && known.power !== power;
    known.power = power;
    await gladys.publishState(projector.featureId(gladys, FEATURE.POWER), power ? 1 : 0);
    if (powerChanged) {
      await gladys.publishSceneEvent(TRIGGERS.POWER_CHANGED, {
        device: deviceId,
        power: power ? 'on' : 'off',
      });
    }
    // Most models answer nothing but the power query in standby.
    if (!power) return;

    const [mute, source, lamp] = await Promise.all([
      client.getMute(),
      client.getSource(),
      client.getLampHours(),
    ]);
    if (mute !== null) {
      await gladys.publishState(projector.featureId(gladys, FEATURE.MUTE), mute ? 1 : 0);
    }
    await publishNumber(gladys, projector.featureId(gladys, FEATURE.LAMP_HOURS), lamp);
    if (source !== null) {
      const sourceChanged = known.source !== undefined && known.source !== source;
      known.source = source;
      await gladys.publishState(projector.featureId(gladys, FEATURE.SOURCE), { text: source });
      if (sourceChanged) {
        await gladys.publishSceneEvent(TRIGGERS.SOURCE_CHANGED, { device: deviceId, source });
      }
    }
  },

  // Manifest action: check the connection from the Configuration screen.
  actions: {
    async test_connection(gladys, { config }) {
      try {
        const power = await clientFor(config).getPower();
        if (power === null) {
          return {
            en: 'The projector answered, but not with a power state.',
            fr: "Le vidéoprojecteur a répondu, mais sans état d'alimentation.",
            de: 'Der Projektor hat geantwortet, aber ohne Betriebszustand.',
            es: 'El proyector respondió, pero sin estado de encendido.',
          };
        }
        return {
          en: `Connected: the projector is ${power ? 'on' : 'in standby'}.`,
          fr: `Connecté : le vidéoprojecteur est ${power ? 'allumé' : 'en veille'}.`,
          de: `Verbunden: Der Projektor ist ${power ? 'an' : 'im Standby'}.`,
          es: `Conectado: el proyector está ${power ? 'encendido' : 'en espera'}.`,
        };
      } catch (err) {
        return {
          en: `Connection failed: ${err.message}`,
          fr: `Échec de la connexion : ${err.message}`,
          de: `Verbindung fehlgeschlagen: ${err.message}`,
          es: `Error de conexión: ${err.message}`,
        };
      }
    },
  },
};
