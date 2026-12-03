import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { projector } from '../src/devices/projector.js';
import { PROJECTOR_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeProjector } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ brand: 'optoma', host: 'h' });
const widget = WIDGETS[PROJECTOR_STATUS_WIDGET];
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the content is rendered exactly as sent', async () => {
  installFakeProjector('optoma', { power: true });
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  await projector.onPoll(gladys, config);
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the status row follows the projector: on, standby, unreachable', async () => {
  const state = { power: true };
  installFakeProjector('optoma', state);
  const color = async () =>
    (await getContent()).components.find((c) => c.type === 'status').items[0].color;
  assert.equal(await color(), 'neutral', 'nothing known yet');
  await projector.onPoll(gladys, config);
  assert.equal(await color(), 'success');
  state.power = false;
  await projector.onPoll(gladys, config);
  assert.equal(await color(), 'warning');
  state.offline = true;
  await assert.rejects(projector.onPoll(gladys, config));
  assert.equal(await color(), 'danger');
});

test('the live tiles reference features the integration publishes', async () => {
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature), tile.device_feature);
});

test('every button works and answers a short four-language toast', async () => {
  const state = { power: false };
  const frames = installFakeProjector('optoma', state);
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 4);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params,
      settings: {},
      config,
    });
    for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang].length <= 200);
  }
  assert.deepEqual(frames, ['~0000 1\r', '~0000 0\r', '~0012 1\r', '~0012 15\r']);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
