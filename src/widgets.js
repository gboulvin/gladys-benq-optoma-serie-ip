// -----------------------------------------------------------------------------
// Dashboard widget: the projector at a glance, with shortcuts. The content is
// DECLARATIVE (no HTML): `value` tiles follow the published states live, the
// `status` rows are computed from what the integration last knew, the buttons
// send commands. `params` are declared here and sent back as-is: the handler
// never receives user input.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, clientFor, lastKnown, projector } from './devices/projector.js';

const logger = createLogger({ name: 'widgets' });

export const PROJECTOR_STATUS_WIDGET = 'projector_status';

// Keys of the `button` actions of the content (forever: dashboards store them).
export const ACTIONS = {
  POWER_ON: 'power_on',
  POWER_OFF: 'power_off',
  HDMI1: 'hdmi1',
  HDMI2: 'hdmi2',
};

const text = (en, fr, de, es) => ({ en, fr, de, es });

function connectionStatus() {
  const { power, reachable } = lastKnown();
  if (reachable === false) {
    return {
      value: text('Unreachable', 'Injoignable', 'Nicht erreichbar', 'Inaccesible'),
      color: WIDGET_COLORS.DANGER,
    };
  }
  if (power === undefined) {
    return {
      value: text('Waiting', 'En attente', 'Wartet', 'En espera'),
      color: WIDGET_COLORS.NEUTRAL,
    };
  }
  return power
    ? { value: text('On', 'Allumé', 'An', 'Encendido'), color: WIDGET_COLORS.SUCCESS }
    : { value: text('Standby', 'En veille', 'Standby', 'En espera'), color: WIDGET_COLORS.WARNING };
}

export const WIDGETS = {
  [PROJECTOR_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${PROJECTOR_STATUS_WIDGET}`);
      return {
        ttl_seconds: 120,
        components: [
          {
            type: 'status',
            items: [
              {
                label: text('Projector', 'Vidéoprojecteur', 'Projektor', 'Proyector'),
                icon: 'monitor',
                ...connectionStatus(),
              },
            ],
          },
          {
            type: 'value',
            label: text('Input', 'Entrée', 'Eingang', 'Entrada'),
            icon: 'cast',
            device_feature: projector.featureId(gladys, FEATURE.SOURCE),
          },
          {
            type: 'value',
            label: text('Lamp hours', 'Heures de lampe', 'Lampenstunden', 'Horas de lámpara'),
            icon: 'clock',
            device_feature: projector.featureId(gladys, FEATURE.LAMP_HOURS),
          },
          {
            type: 'button',
            label: text('Power on', 'Allumer', 'Einschalten', 'Encender'),
            icon: 'power',
            style: 'primary',
            action: { key: ACTIONS.POWER_ON, params: {} },
          },
          {
            type: 'button',
            label: text('Power off', 'Éteindre', 'Ausschalten', 'Apagar'),
            icon: 'power',
            style: 'secondary',
            action: { key: ACTIONS.POWER_OFF, params: {} },
          },
          {
            type: 'button',
            label: 'HDMI 1',
            icon: 'cast',
            style: 'secondary',
            action: { key: ACTIONS.HDMI1, params: {} },
          },
          {
            type: 'button',
            label: 'HDMI 2',
            icon: 'cast',
            style: 'secondary',
            action: { key: ACTIONS.HDMI2, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PROJECTOR_STATUS_WIDGET}.${actionKey}`);
      const done = text(
        'Command sent.',
        'Commande envoyée.',
        'Befehl gesendet.',
        'Comando enviado.',
      );
      if (actionKey === ACTIONS.POWER_ON || actionKey === ACTIONS.POWER_OFF) {
        await projector.onSetValue(gladys, {
          feature: { external_id: projector.featureId(gladys, FEATURE.POWER) },
          value: actionKey === ACTIONS.POWER_ON ? 1 : 0,
          config,
        });
        return done;
      }
      if (actionKey === ACTIONS.HDMI1 || actionKey === ACTIONS.HDMI2) {
        await clientFor(config).setSource(actionKey);
        await gladys.publishState(projector.featureId(gladys, FEATURE.SOURCE), {
          text: actionKey,
        });
        return done;
      }
      // Throwing acks the action as failed: the message reaches the user.
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/**
 * Freshness nudge: ask the core to re-pull every widget now instead of waiting
 * for the content TTL (the status rows come from the last poll).
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
