// -----------------------------------------------------------------------------
// Projector driver: the ASCII control protocols of BenQ and Optoma projectors,
// spoken over a plain TCP socket (the projector's LAN port, or a serial-to-
// Ethernet bridge wired to its RS-232 port). Local only, no cloud.
//
// Each protocol turns an intent ("power on", "read the lamp hours") into the
// bytes to send, and the projector's answer into a value. The socket itself is
// injected (`send`), so the tests never open a connection.
// -----------------------------------------------------------------------------

import net from 'node:net';

// Source keys users store in scenes and widgets: they are forever. Each maps
// to the code the protocol expects (codes can differ between models).
export const SOURCES = ['hdmi1', 'hdmi2', 'vga'];

const OPTOMA_SOURCE_CODES = { hdmi1: '1', hdmi2: '15', vga: '5' };
const BENQ_SOURCE_CODES = { hdmi1: 'hdmi', hdmi2: 'hdmi2', vga: 'RGB' };

const invert = (map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));

const protocols = {
  // Optoma: "~XXnnn v\r", XX = projector id (00-99). Answers "OK", "OK<v>" or
  // "F" on failure.
  optoma: {
    terminator: '\r',
    frame: (config, body) => `~${String(config.projector_id).padStart(2, '0')}${body}\r`,
    commands: {
      power: (on) => `00 ${on ? 1 : 0}`,
      mute: (on) => `105 ${on ? 1 : 0}`,
      source: (key) => `12 ${OPTOMA_SOURCE_CODES[key]}`,
      queryPower: () => '124 1',
      queryMute: () => '355 1',
      querySource: () => '121 1',
      queryLamp: () => '108 1',
    },
    parse(reply) {
      const match = /OK(.*)/.exec(reply);
      return match ? match[1].trim() : null;
    },
    fromPower: (raw) => raw === '1',
    fromMute: (raw) => raw === '1',
    fromSource: (raw) => invert(OPTOMA_SOURCE_CODES)[raw] ?? raw,
    fromLamp: (raw) => Number.parseInt(raw, 10),
  },
  // BenQ: "\r*name=value#\r". Answers "*NAME=VALUE#", "*Block item#" when the
  // command is refused.
  benq: {
    terminator: '#',
    frame: (config, body) => `\r*${body}#\r`,
    commands: {
      power: (on) => `pow=${on ? 'on' : 'off'}`,
      mute: (on) => `mute=${on ? 'on' : 'off'}`,
      source: (key) => `sour=${BENQ_SOURCE_CODES[key]}`,
      queryPower: () => 'pow=?',
      queryMute: () => 'mute=?',
      querySource: () => 'sour=?',
      queryLamp: () => 'ltim=?',
    },
    parse(reply) {
      const match = /\*[A-Za-z0-9]+=([^#\r\n]+)#/.exec(reply);
      return match ? match[1].trim() : null;
    },
    fromPower: (raw) => raw.toUpperCase() === 'ON',
    fromMute: (raw) => raw.toUpperCase() === 'ON',
    fromSource: (raw) => {
      const found = Object.entries(BENQ_SOURCE_CODES).find(
        ([, code]) => code.toUpperCase() === raw.toUpperCase(),
      );
      return found ? found[0] : raw.toLowerCase();
    },
    fromLamp: (raw) => Number.parseInt(raw, 10),
  },
};

export const BRANDS = Object.keys(protocols);

/**
 * Open a TCP connection, send one frame and resolve with what the projector
 * answered. Resolves as soon as the `terminator` is seen, with what was
 * received when `timeoutMs` elapses otherwise (some models stay silent on a
 * command): only a connection failure rejects.
 */
export function tcpSend({ host, port, payload, terminator, timeoutMs = 3000 }) {
  return new Promise((resolve, reject) => {
    let received = '';
    let settled = false;
    const socket = net.connect({ host, port });
    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      if (error) reject(error);
      else resolve(received);
    };
    const timer = setTimeout(() => finish(), timeoutMs);
    socket.setEncoding('latin1');
    socket.on('connect', () => socket.write(payload, 'latin1'));
    socket.on('data', (chunk) => {
      received += chunk;
      if (received.includes(terminator)) finish();
    });
    socket.on('error', finish);
    socket.on('close', () => finish());
  });
}

/**
 * Build a client for the configured projector.
 * @param {{brand: string, host: string, port: number, projector_id: number}} config
 * @param {typeof tcpSend} send injectable transport (tests)
 */
export function createProjector(config, send = tcpSend) {
  const protocol = protocols[config.brand];
  if (!protocol) {
    throw new Error(`Unknown projector brand: ${config.brand}`);
  }
  if (!config.host) {
    throw new Error('No projector address configured');
  }
  const run = async (body) => {
    const reply = await send({
      host: config.host,
      port: config.port,
      payload: protocol.frame(config, body),
      terminator: protocol.terminator,
    });
    return protocol.parse(reply);
  };
  // A write is accepted when the projector did not refuse it (Optoma: "F",
  // BenQ: "Block item"): silence counts as accepted, the poll confirms it.
  const write = async (body) => {
    const reply = await send({
      host: config.host,
      port: config.port,
      payload: protocol.frame(config, body),
      terminator: protocol.terminator,
    });
    if (/^\s*F\b/.test(reply) || /Illegal|Block item/i.test(reply)) {
      throw new Error(`The projector refused the command (${reply.trim()})`);
    }
  };
  const { commands } = protocol;
  return {
    setPower: (on) => write(commands.power(on)),
    setMute: (on) => write(commands.mute(on)),
    setSource(key) {
      if (!SOURCES.includes(key)) throw new Error(`Unknown source: ${key}`);
      return write(commands.source(key));
    },
    async getPower() {
      const raw = await run(commands.queryPower());
      return raw === null ? null : protocol.fromPower(raw);
    },
    async getMute() {
      const raw = await run(commands.queryMute());
      return raw === null ? null : protocol.fromMute(raw);
    },
    async getSource() {
      const raw = await run(commands.querySource());
      return raw === null || raw === '' ? null : protocol.fromSource(raw);
    },
    async getLampHours() {
      const raw = await run(commands.queryLamp());
      const hours = raw === null ? Number.NaN : protocol.fromLamp(raw);
      return Number.isFinite(hours) ? hours : null;
    },
  };
}
