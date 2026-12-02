import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';

const native = resolve('ios/App/App');
const config = JSON.parse(await readFile(join(native, 'capacitor.config.json'), 'utf8'));
assert.equal(config.appId, 'com.smilepay.app');
assert.equal(config.appName, 'Сбер Улыбка');
assert.equal(config.webDir, 'dist');
assert.ok(!config.server?.url, 'Release must load its own web bundle');
const plist = await readFile(join(native, 'Info.plist'), 'utf8');
for (const key of ['NSCameraUsageDescription', 'NSLocationWhenInUseUsageDescription', 'NSLocalNetworkUsageDescription', 'UILaunchStoryboardName']) assert.ok(plist.includes(key));
assert.ok((await readFile(join(native, 'Settings.bundle', 'Root.plist'), 'utf8')).includes('apiBase'), 'Server address setting');
assert.ok((await readFile('ios/App/CapApp-SPM/Package.swift', 'utf8')).includes('CapacitorPushNotifications'), 'Native push plugin');
assert.ok((await readFile(join(native, 'AppDelegate.swift'), 'utf8')).includes('capacitorDidRegisterForRemoteNotifications'), 'Push token is forwarded');
async function walk(dir, prefix = '') {
  for (const item of await readdir(dir, {withFileTypes:true})) {
    const name = join(prefix, item.name);
    if (item.isDirectory()) await walk(join(dir, item.name), name);
    else {
      const hash = async path => createHash('sha256').update(await readFile(path)).digest('hex');
      assert.equal(await hash(join('dist',name)), await hash(join(native,'public',name)), name);
    }
  }
}
await walk('dist');
for (const name of ['pose/vision-module.js','pose/vision-wasm.js','pose/vision.wasm','pose/face.task',...['start','center','left','right','down','up','done'].map(k=>'pose/voice/'+k+'.wav')]) {
  const bytes=await readFile(join(native,'public',name));
  assert.ok(bytes.length>1000, name);
}
console.log('iOS bundle identity, permissions, camera assets and bundled web content verified.');
