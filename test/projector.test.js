import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { createProjector, tcpSend, SOURCES } from '../src/projector.js';

const base = { host: '10.0.0.5', port: 23, projector_id: 0 };

function recorder(reply) {
  const calls = [];
  const send = async (call) => {
    calls.push(call);
    return typeof reply === 'function' ? reply(call) : reply;
  };
  return { calls, send };
}

test('Optoma frames follow the ~XXnnn v protocol, with the projector id', async () => {
  const { calls, send } = recorder('P\r');
  const projector = createProjector({ ...base, brand: 'optoma', projector_id: 7 }, send);
  await projector.setPower(true);
  await projector.setMute(false);
  await projector.setSource('hdmi2');
  assert.deepEqual(
    calls.map((c) => c.payload),
    ['~0700 1\r', '~07105 0\r', '~0712 15\r'],
  );
});

test('Optoma answers are parsed', async () => {
  const answers = { '124 1': 'OK1', '355 1': 'OK0', '121 1': 'OK1', '108 1': 'OK01234' };
  const { send } = recorder(({ payload }) => answers[payload.slice(3).trim()] + '\r');
  const projector = createProjector({ ...base, brand: 'optoma' }, send);
  assert.equal(await projector.getPower(), true);
  assert.equal(await projector.getMute(), false);
  assert.equal(await projector.getSource(), 'hdmi1');
  assert.equal(await projector.getLampHours(), 1234);
});

test('BenQ frames and answers follow the *name=value# protocol', async () => {
  const { calls, send } = recorder((c) =>
    c.payload.includes('pow=?') ? '\r*POW=OFF#\r' : '\r*ltim=?#\r',
  );
  const projector = createProjector({ ...base, brand: 'benq', port: 8000 }, send);
  await projector.setPower(true);
  await projector.setSource('hdmi1');
  assert.deepEqual(
    calls.map((c) => c.payload),
    ['\r*pow=on#\r', '\r*sour=hdmi#\r'],
  );
  assert.equal(await projector.getPower(), false);
  assert.equal(await projector.getLampHours(), null, 'an unparsable answer is not a number');
});

test('a refused command throws, silence counts as accepted', async () => {
  const optoma = createProjector({ ...base, brand: 'optoma' }, async () => 'F\r');
  await assert.rejects(optoma.setPower(true), /refused/);
  const benq = createProjector({ ...base, brand: 'benq' }, async () => '\r*Block item#\r');
  await assert.rejects(benq.setPower(true), /refused/);
  const silent = createProjector({ ...base, brand: 'optoma' }, async () => '');
  await silent.setPower(true);
});

test('invalid setups are rejected before any traffic', async () => {
  assert.throws(() => createProjector({ ...base, brand: 'acme' }, async () => ''), /Unknown/);
  assert.throws(
    () => createProjector({ ...base, brand: 'benq', host: '' }, async () => ''),
    /address/,
  );
  const projector = createProjector({ ...base, brand: 'benq' }, async () => '');
  assert.throws(() => projector.setSource('scart'), /Unknown source/);
  assert.ok(SOURCES.length > 0);
});

test('tcpSend talks to a local socket and stops at the terminator', async () => {
  const server = net.createServer((socket) => {
    socket.on('data', (data) => socket.write(`OK1\r(${data.toString().trim()})`));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const reply = await tcpSend({
      host: '127.0.0.1',
      port: server.address().port,
      payload: '~0000 1\r',
      terminator: '\r',
      timeoutMs: 1000,
    });
    assert.match(reply, /^OK1\r/);
  } finally {
    server.close();
  }
});

test('tcpSend rejects when nobody listens', async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  await assert.rejects(
    tcpSend({ host: '127.0.0.1', port, payload: 'x', terminator: '\r', timeoutMs: 500 }),
  );
});
