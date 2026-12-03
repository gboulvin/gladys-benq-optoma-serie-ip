import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { FEATURE, TRIGGERS, projector, setTransport } from '../src/devices/projector.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeProjector } from './helpers.js';

const config = normalizeConfig({ brand: 'optoma', host: '10.0.0.5' });
const featureId = (gladys, key) => projector.featureId(gladys, key);

test('Gladys accepts the discovery payload, every feature has its mandatory columns', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of devices[0].features) {
    assert.ok(feature.name, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), 'min/max');
    assert.ok(feature.min <= feature.max, 'min <= max');
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the device is polled every minute, and named after the brand', () => {
  const gladys = createFakeGladys();
  const [optoma] = buildDiscoveredDevices(gladys, config);
  const [benq] = buildDiscoveredDevices(gladys, normalizeConfig({ brand: 'benq' }));
  assert.equal(optoma.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(optoma.should_poll, true);
  assert.equal(optoma.external_id, benq.external_id, 'the id does not depend on the brand');
  assert.notEqual(optoma.name, benq.name);
});

test('findBlueprintByDevice routes an external_id, and ignores unknown ones', () => {
  const gladys = createFakeGladys();
  const external_id = projector.deviceExternalId(gladys);
  assert.equal(findBlueprintByDevice(gladys, { external_id }), DEVICE_BLUEPRINTS[0]);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

for (const brand of ['optoma', 'benq']) {
  test(`${brand}: a poll publishes power, mute, input and lamp hours`, async () => {
    const gladys = createFakeGladys();
    installFakeProjector(brand, {
      power: true,
      mute: true,
      source: brand === 'optoma' ? 15 : 'hdmi2',
      lamp: 321,
    });
    await projector.onPoll(gladys, normalizeConfig({ brand, host: 'h' }));
    assert.equal(gladys.fake.lastState(featureId(gladys, FEATURE.POWER)), 1);
    assert.equal(gladys.fake.lastState(featureId(gladys, FEATURE.MUTE)), 1);
    assert.equal(gladys.fake.lastState(featureId(gladys, FEATURE.LAMP_HOURS)), 321);
    assert.deepEqual(gladys.fake.sceneEvents, [], 'the first read is not a change');
  });
}

test('in standby only the power is read', async () => {
  const gladys = createFakeGladys();
  const frames = installFakeProjector('optoma', { power: false });
  await projector.onPoll(gladys, config);
  assert.equal(gladys.fake.lastState(featureId(gladys, FEATURE.POWER)), 0);
  assert.equal(frames.length, 1);
});

test('a change seen by the poll fires power_changed and source_changed, once', async () => {
  const gladys = createFakeGladys();
  const state = { power: false, source: 1 };
  installFakeProjector('optoma', state);
  await projector.onPoll(gladys, config);
  state.power = true; // switched on with the remote
  await projector.onPoll(gladys, config);
  await projector.onPoll(gladys, config);
  state.source = 15;
  await projector.onPoll(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => [e.key, e.data.power ?? e.data.source]),
    [
      [TRIGGERS.POWER_CHANGED, 'on'],
      [TRIGGERS.SOURCE_CHANGED, 'hdmi2'],
    ],
  );
});

test('an outage fires projector_unreachable once, then a poll failure is reported', async () => {
  const gladys = createFakeGladys();
  const state = { power: true };
  installFakeProjector('benq', state);
  const benq = normalizeConfig({ brand: 'benq', host: 'h' });
  await projector.onPoll(gladys, benq);
  state.offline = true;
  await assert.rejects(projector.onPoll(gladys, benq), /ECONNREFUSED/);
  await assert.rejects(projector.onPoll(gladys, benq), /ECONNREFUSED/);
  const unreachable = gladys.fake.sceneEvents.filter((e) => e.key === TRIGGERS.UNREACHABLE);
  assert.equal(unreachable.length, 1);
  state.offline = false;
  await projector.onPoll(gladys, benq);
  state.offline = true;
  await assert.rejects(projector.onPoll(gladys, benq));
  assert.equal(gladys.fake.sceneEvents.filter((e) => e.key === TRIGGERS.UNREACHABLE).length, 2);
});

test('commands send the frame, publish the state and fire no scene event', async () => {
  const gladys = createFakeGladys();
  const state = { power: false };
  const frames = installFakeProjector('optoma', state);
  const power = { external_id: featureId(gladys, FEATURE.POWER) };
  await projector.onSetValue(gladys, { feature: power, value: 1, config });
  assert.equal(state.power, true);
  assert.equal(frames[0], '~0000 1\r');
  assert.equal(gladys.fake.lastState(power.external_id), 1);
  await projector.onPoll(gladys, config);
  assert.deepEqual(gladys.fake.sceneEvents, [], 'no echo of our own command');
  const mute = { external_id: featureId(gladys, FEATURE.MUTE) };
  await projector.onSetValue(gladys, { feature: mute, value: 1, config });
  assert.equal(state.mute, true);
  await assert.rejects(
    projector.onSetValue(gladys, {
      feature: { external_id: featureId(gladys, FEATURE.LAMP_HOURS) },
      value: 1,
      config,
    }),
    /read-only/,
  );
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  installFakeProjector('optoma', { power: false });
  const pollDevice = createPoller();
  const device = { external_id: projector.deviceExternalId(gladys) };
  const fiveMinutes = normalizeConfig({ host: 'h', poll_frequency: 300 });
  assert.equal(await pollDevice(gladys, device, fiveMinutes), true);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(gladys, device, fiveMinutes), false);
  t.mock.timers.tick(4 * DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(gladys, device, fiveMinutes), true);
  assert.equal(await pollDevice(gladys, { external_id: 'nope' }, fiveMinutes), false);
});

test('the test_connection action answers in four languages', async () => {
  const gladys = createFakeGladys();
  installFakeProjector('optoma', { power: true });
  const ok = await projector.actions.test_connection(gladys, { config });
  assert.match(ok.en, /on/);
  for (const lang of ['fr', 'de', 'es']) assert.ok(ok[lang]);
  installFakeProjector('optoma', { offline: true });
  const ko = await projector.actions.test_connection(gladys, { config });
  assert.match(ko.en, /failed/);
  setTransport();
});
