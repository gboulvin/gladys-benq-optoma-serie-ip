import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces numeric strings from a form', () => {
  const config = normalizeConfig({
    brand: 'benq',
    host: ' 192.168.1.50 ',
    port: '8000',
    projector_id: '3',
    poll_frequency: '600',
  });
  assert.equal(config.brand, 'benq');
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.port, 8000);
  assert.equal(config.projector_id, 3);
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the defaults for unknown or invalid values', () => {
  const config = normalizeConfig({ brand: 'acme', port: 'abc', poll_frequency: '' });
  assert.equal(config.brand, DEFAULT_CONFIG.brand);
  assert.equal(config.port, DEFAULT_CONFIG.port);
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
});
