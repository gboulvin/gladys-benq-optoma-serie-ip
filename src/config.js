// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest. This module provides the defaults and
// normalizes the received object so the rest of the code never meets
// `undefined`.
// -----------------------------------------------------------------------------

import { BRANDS } from './projector.js';

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  brand: 'optoma', // 'optoma' | 'benq'
  host: '',
  port: 23, // Optoma LAN control; BenQ serial bridges usually listen on 8000
  projector_id: 0, // Optoma projector id (00-99)
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

const toNumber = (value, fallback) => {
  const number = Number(value);
  return value === undefined || value === null || value === '' || !Number.isFinite(number)
    ? fallback
    : number;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    brand: BRANDS.includes(raw.brand) ? raw.brand : DEFAULT_CONFIG.brand,
    host: typeof raw.host === 'string' ? raw.host.trim() : DEFAULT_CONFIG.host,
    port: toNumber(raw.port, DEFAULT_CONFIG.port),
    projector_id: toNumber(raw.projector_id, DEFAULT_CONFIG.projector_id),
    poll_frequency: toNumber(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
