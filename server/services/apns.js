/* Нативные push для iOS-сборки (Apple Push Notification service, HTTP/2 + JWT ES256), без библиотек.
 * Включается переменными APNS_KEY_FILE (.p8), APNS_KEY_ID, APNS_TEAM_ID — нужен платный аккаунт Apple Developer.
 * Не настроено — сервер честно сообщает об этом, остальные каналы работают. */
'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const http2 = require('node:http2');
const b64u = v => Buffer.from(v).toString('base64url');

function transport(host, headers, body) {
  return new Promise((resolve, reject) => {
    const client = http2.connect(host);
    client.setTimeout(8000, () => { client.destroy(); reject(new Error('APNs timeout')); });
    client.on('error', reject);
    const req = client.request(headers);
    let status = 0, text = '';
    req.on('response', h => { status = h[':status']; });
    req.setEncoding('utf8');
    req.on('data', c => { text += c; });
    req.on('end', () => { client.close(); resolve({ status, text }); });
    req.on('error', reject);
    req.end(body);
  });
}

module.exports = ({ env = process.env, now = Date.now, send: wire = transport } = {}) => {
  let key = null; try { if (env.APNS_KEY_FILE) key = crypto.createPrivateKey(fs.readFileSync(env.APNS_KEY_FILE)); } catch {}
  const keyId = env.APNS_KEY_ID, team = env.APNS_TEAM_ID, topic = env.APNS_TOPIC || 'com.smilepay.app';
  const host = env.APNS_HOST || 'https://api.push.apple.com';
  const configured = !!(key && keyId && team);
  let jwt = null, jwtAt = 0;
  function token() {
    if (jwt && now() - jwtAt < 45 * 60000) return jwt;  // Apple просит менять не чаще раза в 20 минут и не реже раза в час
    jwtAt = now();
    const head = `${b64u(JSON.stringify({ alg: 'ES256', kid: keyId }))}.${b64u(JSON.stringify({ iss: team, iat: Math.floor(jwtAt / 1000) }))}`;
    return (jwt = `${head}.${b64u(crypto.sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }))}`);
  }
  const payload = note => JSON.stringify({ aps: { alert: { title: note.title, body: note.body }, sound: 'default', 'thread-id': note.kind }, url: note.url || '#home', id: note.id });
  async function send(deviceToken, note) {
    const r = await wire(host, { ':method': 'POST', ':path': `/3/device/${deviceToken}`, authorization: `bearer ${token()}`, 'apns-topic': topic, 'apns-push-type': 'alert', 'apns-priority': '10' }, payload(note));
    return { ok: r.status === 200, gone: r.status === 410 || /BadDeviceToken|Unregistered/.test(r.text || ''), status: r.status };
  }
  return { configured, send, payload, token };
};
