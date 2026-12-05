import assert from 'node:assert/strict';
import { createDecipheriv, randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { createAuthorization } from '../web/auth.js';
import { configJs } from '../scripts/config.mjs';

test('encrypts UTF-8 bearer tokens with a fresh IV for each request', async () => {
  const key = randomBytes(32);
  const apiToken = '栞のテスト';
  const authorization = createAuthorization({ apiToken, apiTokenAesKey: key.toString('base64') });
  const [first, second] = await Promise.all([authorization(), authorization()]);
  const packets = [first, second].map(header => {
    assert.match(header, /^Bearer v1\.[A-Za-z0-9_-]+$/);
    const packet = Buffer.from(header.slice('Bearer v1.'.length), 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', key, packet.subarray(0, 12));
    decipher.setAuthTag(packet.subarray(-16));
    const token = Buffer.concat([decipher.update(packet.subarray(12, -16)), decipher.final()]);
    assert.equal(token.toString('utf8'), apiToken);
    return packet;
  });
  assert.notDeepEqual(packets[0].subarray(0, 12), packets[1].subarray(0, 12));
});

test('requires a token and a canonical base64-encoded 256-bit key', () => {
  const env = { API_TOKEN: 'test', API_TOKEN_AES_KEY: Buffer.alloc(32).toString('base64') };
  assert.doesNotThrow(() => configJs(env));
  assert.throws(() => configJs({ ...env, API_TOKEN: '' }), /API_TOKEN/);
  for (const key of ['', Buffer.alloc(16).toString('base64'), env.API_TOKEN_AES_KEY.slice(0, -1), 'A'.repeat(42) + 'B=']) {
    assert.throws(() => configJs({ ...env, API_TOKEN_AES_KEY: key }), /API_TOKEN_AES_KEY/);
  }
});
