import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { FEATURE, TRIGGERS, projector } from '../src/devices/projector.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeProjector } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ brand: 'benq', host: 'h' });
const declared = (key) => manifest.scene_actions.find((a) => a.key === key);
const outputKeys = (key) => declared(key).outputs.map((o) => o.key);

test('set_power switches the projector and returns the declared output', async () => {
  const gladys = createFakeGladys();
  const state = { power: false };
  installFakeProjector('benq', state);
  const outputs = await SCENE_ACTIONS.set_power(gladys, { fields: { state: 'on' }, config });
  assert.deepEqual(outputs, { power: true });
  assert.equal(state.power, true);
  assert.deepEqual(Object.keys(outputs), outputKeys('set_power'));
  assert.equal(gladys.fake.lastState(projector.featureId(gladys, FEATURE.POWER)), 1);
  assert.deepEqual(await SCENE_ACTIONS.set_power(gladys, { fields: { state: 'off' }, config }), {
    power: false,
  });
});

test('set_source sends the input and publishes it', async () => {
  const gladys = createFakeGladys();
  const frames = installFakeProjector('benq', { power: true });
  const outputs = await SCENE_ACTIONS.set_source(gladys, { fields: { source: 'hdmi2' }, config });
  assert.deepEqual(outputs, { source: 'hdmi2' });
  assert.equal(frames[0], '\r*sour=hdmi2#\r');
  assert.deepEqual(Object.keys(outputs), outputKeys('set_source'));
});

test('set_source fails the action when the projector is unreachable', async () => {
  const gladys = createFakeGladys();
  installFakeProjector('benq', { offline: true });
  await assert.rejects(SCENE_ACTIONS.set_source(gladys, { fields: { source: 'vga' }, config }));
});

test('refresh_status reports reachability instead of failing', async () => {
  const gladys = createFakeGladys();
  const state = { power: true, lamp: 10 };
  installFakeProjector('benq', state);
  assert.deepEqual(await SCENE_ACTIONS.refresh_status(gladys, { fields: {}, config }), {
    reachable: true,
  });
  assert.equal(gladys.fake.lastState(projector.featureId(gladys, FEATURE.LAMP_HOURS)), 10);
  state.offline = true;
  assert.deepEqual(await SCENE_ACTIONS.refresh_status(gladys, { fields: {}, config }), {
    reachable: false,
  });
  assert.deepEqual(Object.keys({ reachable: 1 }), outputKeys('refresh_status'));
});

test('every trigger the device fires only carries keys the manifest declares', async () => {
  const gladys = createFakeGladys();
  const state = { power: false, source: 'hdmi' };
  installFakeProjector('benq', state);
  await projector.onPoll(gladys, config);
  state.power = true;
  await projector.onPoll(gladys, config);
  state.source = 'RGB';
  await projector.onPoll(gladys, config);
  state.offline = true;
  await assert.rejects(projector.onPoll(gladys, config));
  const fired = new Set(gladys.fake.sceneEvents.map((e) => e.key));
  assert.deepEqual([...fired].sort(), Object.values(TRIGGERS).sort());
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const keys = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const [name, value] of Object.entries(data)) {
      assert.ok(keys.includes(name), `${key}.data.${name} would be dropped by the core`);
      assert.notEqual(typeof value, 'object');
    }
    assert.equal(data.device, projector.deviceExternalId(gladys));
  }
});
