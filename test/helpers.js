// A fake projector answering the way the real protocols do, without any socket.
import { setTransport, resetKnownState } from '../src/devices/projector.js';

/**
 * @param {'optoma'|'benq'} brand
 * @param {object} state mutable projector state: { power, mute, source, lamp }
 * @returns the list of frames received
 */
export function installFakeProjector(brand, state) {
  const frames = [];
  resetKnownState();
  setTransport(async ({ payload }) => {
    frames.push(payload);
    if (state.offline) throw new Error('connect ECONNREFUSED');
    if (brand === 'optoma') {
      const body = payload.replace(/^~\d\d/, '').trim();
      if (body === '124 1') return `OK${state.power ? 1 : 0}\r`;
      if (body === '355 1') return `OK${state.mute ? 1 : 0}\r`;
      if (body === '121 1') return `OK${state.source ?? 1}\r`;
      if (body === '108 1') return `OK${String(state.lamp ?? 0).padStart(5, '0')}\r`;
      if (body.startsWith('00 ')) state.power = body.endsWith('1');
      if (body.startsWith('105 ')) state.mute = body.endsWith('1');
      return 'P\r';
    }
    const body = payload.replace(/[\r*#]/g, '');
    if (body === 'pow=?') return `\r*POW=${state.power ? 'ON' : 'OFF'}#\r`;
    if (body === 'mute=?') return `\r*MUTE=${state.mute ? 'ON' : 'OFF'}#\r`;
    if (body === 'sour=?') return `\r*SOUR=${state.source ?? 'hdmi'}#\r`;
    if (body === 'ltim=?') return `\r*LTIM=${state.lamp ?? 0}#\r`;
    if (body.startsWith('pow=')) state.power = body.endsWith('on');
    if (body.startsWith('mute=')) state.mute = body.endsWith('on');
    if (body.startsWith('sour=')) state.source = body.slice(5);
    // A real BenQ echoes the new value of an accepted command.
    return `\r*${body.toUpperCase()}#\r`;
  });
  return frames;
}
